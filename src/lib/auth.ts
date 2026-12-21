import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getStoredAdminAuth } from "./db";
import type { AdminSession } from "./types";

export const SESSION_COOKIE_NAME = "ruben_portfolio_session";

const SESSION_DURATION_SHORT_SEC = 60 * 60 * 24; // 24 hours
const SESSION_DURATION_LONG_SEC = 60 * 60 * 24 * 7; // 7 days

const LOGIN_MAX_ATTEMPTS = 6;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

const DEV_EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");

function getSessionSecret(): string | null {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  if (process.env.NODE_ENV !== "production") return DEV_EPHEMERAL_SECRET;
  return null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPasswordHash(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const expected = Buffer.from(expectedHex, "hex");
    const derived = crypto.scryptSync(password, salt, expected.length);
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export interface EffectiveAdminAuth {
  source: "database" | "env";
  username: string;
  sessionVersion: number;
  passwordHash?: string;
  plainEnvPassword?: string;
}

export async function getEffectiveAdminAuth(): Promise<EffectiveAdminAuth | null> {
  const forceEnv = process.env.ADMIN_FORCE_ENV_AUTH === "true";
  if (!forceEnv) {
    const stored = await getStoredAdminAuth();
    if (stored?.username && stored?.passwordHash) {
      return {
        source: "database",
        username: stored.username,
        sessionVersion: stored.sessionVersion || 1,
        passwordHash: stored.passwordHash,
      };
    }
  }

  const envUsername = process.env.ADMIN_USERNAME?.trim();
  const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const envPlain = process.env.ADMIN_PASSWORD;

  if (!envUsername) return null;
  if (envHash) {
    return {
      source: "env",
      username: envUsername,
      sessionVersion: 1,
      passwordHash: envHash,
    };
  }
  if (envPlain && envPlain.length > 0) {
    return {
      source: "env",
      username: envUsername,
      sessionVersion: 1,
      plainEnvPassword: envPlain,
    };
  }
  return null;
}

export function verifyCredentialsAgainstAuth(
  username: string,
  password: string,
  auth: EffectiveAdminAuth
): boolean {
  const userMatches = timingSafeStringEqual(
    username.trim().toLowerCase(),
    auth.username.trim().toLowerCase()
  );
  let passMatches = false;
  if (auth.passwordHash) {
    passMatches = verifyPasswordHash(password, auth.passwordHash);
  } else if (auth.plainEnvPassword !== undefined) {
    passMatches = timingSafeStringEqual(password, auth.plainEnvPassword);
  }
  return userMatches && passMatches;
}

export function createSessionToken(
  username: string,
  sessionVersion: number,
  rememberMe = false
): { token: string; maxAge: number } | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const maxAge = rememberMe
    ? SESSION_DURATION_LONG_SEC
    : SESSION_DURATION_SHORT_SEC;
  const payload: AdminSession = {
    username,
    sessionVersion,
    exp: Math.floor(Date.now() / 1000) + maxAge,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return { token: `${encoded}.${signature}`, maxAge };
}

export function decodeAndVerifyToken(token: string): AdminSession | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<AdminSession>;
    if (
      typeof parsed.username !== "string" ||
      typeof parsed.sessionVersion !== "number" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return {
      username: parsed.username,
      sessionVersion: parsed.sessionVersion,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export async function getActiveSessionFromCookie(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = decodeAndVerifyToken(token);
  if (!decoded) return null;

  const auth = await getEffectiveAdminAuth();
  if (!auth) return null;

  if (
    !timingSafeStringEqual(
      decoded.username.toLowerCase(),
      auth.username.toLowerCase()
    )
  ) {
    return null;
  }
  if (decoded.sessionVersion !== auth.sessionVersion) {
    return null;
  }
  return decoded;
}

export function isSameOriginRequest(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin || !host) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export async function requireAdmin(
  request: Request
): Promise<
  | { session: AdminSession; response?: undefined }
  | { session?: undefined; response: NextResponse }
> {
  if (!isSameOriginRequest(request)) {
    return {
      response: NextResponse.json(
        { error: "Cross-origin request rejected" },
        { status: 403 }
      ),
    };
  }

  const session = await getActiveSessionFromCookie();
  if (!session) {
    return {
      response: NextResponse.json(
        { error: "Unauthorized. Please sign in at /admin." },
        { status: 401 }
      ),
    };
  }

  return { session };
}

export function setSessionCookie(
  response: NextResponse,
  token: string,
  maxAge: number
): void {
  const isProd = process.env.NODE_ENV === "production";
  const isSecure =
    isProd &&
    (process.env.VERCEL === "1" ||
      process.env.FORCE_SECURE_COOKIE === "true" ||
      process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://"));

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge,
    secure: Boolean(isSecure),
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "local";
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
    loginAttempts.set(key, entry);
  }
}

export function clearLoginFailures(key: string): void {
  loginAttempts.delete(key);
}
