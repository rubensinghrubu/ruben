import { NextResponse } from "next/server";
import {
  createSessionToken,
  getEffectiveAdminAuth,
  hashPassword,
  requireAdmin,
  setSessionCookie,
  verifyCredentialsAgainstAuth,
} from "@/lib/auth";
import { updateStoredAdminAuth } from "@/lib/db";
import { changeCredentialsSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(request: Request) {
  const guard = await requireAdmin(request);
  if (guard.response) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = changeCredentialsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input." },
      { status: 400 }
    );
  }

  const currentAuth = await getEffectiveAdminAuth();
  if (!currentAuth) {
    return NextResponse.json(
      { error: "Admin auth configuration not found." },
      { status: 503 }
    );
  }

  if (
    !verifyCredentialsAgainstAuth(
      currentAuth.username,
      parsed.data.currentPassword,
      currentAuth
    )
  ) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 401 }
    );
  }

  const nextUsername = parsed.data.newUsername?.trim() || currentAuth.username;
  const nextPasswordHash = parsed.data.newPassword
    ? hashPassword(parsed.data.newPassword)
    : currentAuth.passwordHash || hashPassword(parsed.data.currentPassword);

  if (
    !parsed.data.newPassword &&
    nextUsername.toLowerCase() === currentAuth.username.toLowerCase()
  ) {
    return NextResponse.json(
      { error: "Provide a new username or new password to update." },
      { status: 400 }
    );
  }

  const nextVersion = (currentAuth.sessionVersion || 1) + 1;

  try {
    await updateStoredAdminAuth({
      username: nextUsername,
      passwordHash: nextPasswordHash,
      sessionVersion: nextVersion,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Failed to save admin credentials:", error);
    return NextResponse.json(
      {
        error:
          "Failed to persist credentials. On read-only serverless hosting, connect Supabase or update ADMIN_USERNAME / ADMIN_PASSWORD in Vercel Environment Variables.",
      },
      { status: 500 }
    );
  }

  const sessionObj = createSessionToken(nextUsername, nextVersion, false);
  const response = NextResponse.json({
    ok: true,
    username: nextUsername,
    message: "Credentials updated and other sessions revoked.",
  });
  if (sessionObj) {
    setSessionCookie(response, sessionObj.token, sessionObj.maxAge);
  }
  return response;
}
