import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  createItem,
  getAllSiteData,
  getBackendInfo,
  reorderItems,
} from "@/lib/db";
import { itemInputSchema, reorderSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const guard = await requireAdmin(request);
  if (guard.response) return guard.response;

  try {
    const [data, backend] = await Promise.all([
      getAllSiteData(),
      getBackendInfo(),
    ]);
    return NextResponse.json(
      { ...data, backend },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("Admin GET items error:", error);
    return NextResponse.json(
      { error: "Failed to load portfolio data." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireAdmin(request);
  if (guard.response) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = itemInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid item data." },
      { status: 400 }
    );
  }

  try {
    const created = await createItem(parsed.data);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    console.error("Admin POST item error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to create portfolio item.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const guard = await requireAdmin(request);
  if (guard.response) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid reorder payload." },
      { status: 400 }
    );
  }

  try {
    const items = await reorderItems(parsed.data.orderedIds);
    return NextResponse.json({ items });
  } catch (error) {
    console.error("Admin PATCH reorder error:", error);
    return NextResponse.json(
      { error: "Failed to reorder items." },
      { status: 500 }
    );
  }
}
