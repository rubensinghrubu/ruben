import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { isSafeUrl } from "@/lib/validation";
import { isGooglePhotosShareUrl, normalizeImageUrl } from "@/lib/video";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED_GP_HOSTS = new Set(["photos.app.goo.gl", "photos.google.com"]);
const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 512 * 1024;
const FETCH_TIMEOUT_MS = 6000;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractOgImage(html: string): string | null {
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) {
      return decodeHtmlEntities(match[1].trim());
    }
  }
  return null;
}

function upgradeGoogleUserContentUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return null;
    if (!/^lh\d*\.googleusercontent\.com$/i.test(parsed.hostname)) return null;

    // Strip small OG crop suffixes like =w600-h315-p-k and request crisp 1600px width
    const stripped = parsed.toString().replace(/=[^/?#]*$/, "");
    return `${stripped}=w1600`;
  } catch {
    return null;
  }
}

async function fetchGooglePhotosHtml(startUrl: string): Promise<string> {
  let current = new URL(startUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const host = current.hostname.replace(/^www\./, "").toLowerCase();
      if (current.protocol !== "https:" || !ALLOWED_GP_HOSTS.has(host)) {
        throw new Error("Blocked non-Google-Photos redirect target.");
      }

      const res = await fetch(current.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; PortfolioPreview/1.0; +https://localhost)",
          Accept: "text/html,application/xhtml+xml",
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) break;
        current = new URL(location, current);
        continue;
      }

      if (!res.ok) {
        throw new Error(`Google Photos returned HTTP ${res.status}.`);
      }

      const reader = res.body?.getReader();
      if (!reader) return "";
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (total < MAX_BODY_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          total += value.byteLength;
        }
      }
      await reader.cancel().catch(() => undefined);
      return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8");
    }

    throw new Error("Too many redirects from Google Photos.");
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (auth.response) return auth.response;

  let body: { url?: unknown };
  try {
    body = (await request.json()) as { url?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
  if (!rawUrl || !isSafeUrl(rawUrl)) {
    return NextResponse.json(
      { error: "Please provide a valid https:// image URL." },
      { status: 400 }
    );
  }

  const normalized = normalizeImageUrl(rawUrl);
  if (normalized !== rawUrl) {
    return NextResponse.json({
      url: normalized,
      kind: "drive",
      warning:
        "Converted Google Drive link to a direct image preview. Make sure Drive sharing is set to 'Anyone with the link'.",
    });
  }

  if (!isGooglePhotosShareUrl(rawUrl)) {
    return NextResponse.json({ url: rawUrl, kind: "direct" });
  }

  try {
    const html = await fetchGooglePhotosHtml(rawUrl);
    const ogImage = extractOgImage(html);
    const upgraded = ogImage ? upgradeGoogleUserContentUrl(ogImage) : null;

    if (!upgraded) {
      return NextResponse.json(
        {
          error:
            "Could not extract a direct image from that Google Photos link. Make sure it's a public shared photo link, or download and upload the image file directly.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      url: upgraded,
      kind: "google-photos",
      warning:
        "Extracted direct Google Photos image. These links can expire over time — uploading the image file directly is recommended for permanent reliability.",
    });
  } catch (err) {
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "Timed out reaching Google Photos. Upload the image file directly instead."
        : "Could not read that Google Photos link. Upload the image file directly instead.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
