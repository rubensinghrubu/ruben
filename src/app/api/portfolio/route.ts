import { NextResponse } from "next/server";
import { getPublicSiteData } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const data = await getPublicSiteData();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Failed to fetch public portfolio data:", error);
    return NextResponse.json(
      { error: "Failed to load portfolio content." },
      { status: 500 }
    );
  }
}
