import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getAllSiteData, replaceAllData } from "@/lib/db";
import { backupImportSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (guard.response) return guard.response;

  const data = await getAllSiteData();
  const payload = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: 1,
      profile: data.profile,
      items: data.items,
    },
    null,
    2
  );

  return new NextResponse(payload, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="portfolio-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  const guard = await requireAdmin(request);
  if (guard.response) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON file." }, { status: 400 });
  }

  const parsed = backupImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Backup format is invalid." },
      { status: 400 }
    );
  }

  try {
    const result = await replaceAllData(parsed.data.profile, parsed.data.items);
    return NextResponse.json({
      ok: true,
      count: result.items.length,
      profile: result.profile,
      items: result.items,
    });
  } catch (error) {
    console.error("Backup import failed:", error);
    return NextResponse.json(
      { error: "Failed to import backup." },
      { status: 500 }
    );
  }
}
