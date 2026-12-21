import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getAllSiteData, updateProfile } from "@/lib/db";
import { profileSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (guard.response) return guard.response;

  const { profile } = await getAllSiteData();
  return NextResponse.json(
    { profile },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function PUT(request: Request) {
  const guard = await requireAdmin(request);
  if (guard.response) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile settings." },
      { status: 400 }
    );
  }

  try {
    const profile = await updateProfile(parsed.data);
    return NextResponse.json({ profile });
  } catch (error) {
    console.error("Admin PUT profile error:", error);
    return NextResponse.json(
      { error: "Failed to save profile settings." },
      { status: 500 }
    );
  }
}
