import { NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  clearSessionCookie,
  createSessionToken,
  getActiveSessionFromCookie,
  getClientIp,
  getEffectiveAdminAuth,
  isSameOriginRequest,
  recordLoginFailure,
  setSessionCookie,
  verifyCredentialsAgainstAuth,
} from "@/lib/auth";
import { getBackendInfo } from "@/lib/db";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const [session, backend] = await Promise.all([
      getActiveSessionFromCookie(),
      getBackendInfo(),
    ]);

    return NextResponse.json(
      {
        authenticated: Boolean(session),
        username: session?.username ?? null,
        backend,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("Auth status error:", error);
    return NextResponse.json(
      { error: "Unable to verify session status." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin request rejected." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid credentials format." },
      { status: 400 }
    );
  }

  const ip = getClientIp(request);
  const rateKey = `${ip}:${parsed.data.username.toLowerCase()}`;
  const limit = checkLoginRateLimit(rateKey);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed attempts. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minute(s).`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const auth = await getEffectiveAdminAuth();
  if (!auth) {
    return NextResponse.json(
      {
        error:
          "Admin credentials are not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD, and SESSION_SECRET in your environment variables (.env.local or Vercel Settings).",
      },
      { status: 503 }
    );
  }

  const valid = verifyCredentialsAgainstAuth(
    parsed.data.username,
    parsed.data.password,
    auth
  );

  if (!valid) {
    recordLoginFailure(rateKey);
    return NextResponse.json(
      { error: "Invalid username or password." },
      { status: 401 }
    );
  }

  clearLoginFailures(rateKey);

  const sessionObj = createSessionToken(
    auth.username,
    auth.sessionVersion,
    parsed.data.rememberMe
  );
  if (!sessionObj) {
    return NextResponse.json(
      {
        error:
          "SESSION_SECRET is missing or too short (minimum 16 characters). Configure it in environment variables.",
      },
      { status: 503 }
    );
  }

  const backend = await getBackendInfo();
  const response = NextResponse.json({
    authenticated: true,
    username: auth.username,
    backend,
  });
  setSessionCookie(response, sessionObj.token, sessionObj.maxAge);
  return response;
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin request rejected." },
      { status: 403 }
    );
  }
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
