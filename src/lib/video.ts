import type { ItemCategory, VideoAspect } from "./types";
import { isSafeUrl } from "./validation";

export type VideoSource =
  | { kind: "none" }
  | { kind: "file"; src: string }
  | { kind: "youtube"; embedUrl: string; thumbnailUrl: string; videoId: string }
  | { kind: "vimeo"; embedUrl: string; videoId: string }
  | { kind: "instagram"; embedUrl: string }
  | { kind: "drive"; embedUrl: string }
  | { kind: "external"; href: string };

const DIRECT_VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogv|ogg)(\?.*)?$/i;

export function parseVideoSource(rawUrl?: string | null): VideoSource {
  const url = (rawUrl || "").trim();
  if (!url || !isSafeUrl(url)) return { kind: "none" };

  if (url.startsWith("/api/media/") || url.startsWith("/samples/")) {
    return { kind: "file", src: url };
  }

  if (DIRECT_VIDEO_EXT.test(url)) {
    return { kind: "file", src: url };
  }

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    // Vercel Blob / Supabase Storage direct video objects
    if (
      (host.endsWith(".public.blob.vercel-storage.com") ||
        host.includes(".supabase.co")) &&
      DIRECT_VIDEO_EXT.test(parsed.pathname)
    ) {
      return { kind: "file", src: url };
    }

    // YouTube
    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com" ||
      host === "youtu.be"
    ) {
      let videoId = "";
      if (host === "youtu.be") {
        videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
      } else if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.split("/")[2] || "";
      } else if (parsed.pathname.startsWith("/shorts/")) {
        videoId = parsed.pathname.split("/")[2] || "";
      } else if (parsed.pathname.startsWith("/live/")) {
        videoId = parsed.pathname.split("/")[2] || "";
      } else {
        videoId = parsed.searchParams.get("v") || "";
      }

      if (/^[a-zA-Z0-9_-]{6,15}$/.test(videoId)) {
        return {
          kind: "youtube",
          videoId,
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        };
      }
    }

    // Vimeo
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const match = parsed.pathname.match(/(?:\/video)?\/(\d{6,12})/);
      if (match) {
        const videoId = match[1];
        return {
          kind: "vimeo",
          videoId,
          embedUrl: `https://player.vimeo.com/video/${videoId}?dnt=1&title=0&byline=0&portrait=0`,
        };
      }
    }

    // Instagram Reel / Post
    if (host === "instagram.com") {
      const match = parsed.pathname.match(/^\/(reel|reels|p)\/([a-zA-Z0-9_-]+)/);
      if (match) {
        const kind = match[1] === "p" ? "p" : "reel";
        return {
          kind: "instagram",
          embedUrl: `https://www.instagram.com/${kind}/${match[2]}/embed/`,
        };
      }
    }

    // Google Drive
    if (host === "drive.google.com") {
      const match = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const id = match?.[1] || parsed.searchParams.get("id") || "";
      if (/^[a-zA-Z0-9_-]{10,}$/.test(id)) {
        return {
          kind: "drive",
          embedUrl: `https://drive.google.com/file/d/${id}/preview`,
        };
      }
    }

    return { kind: "external", href: url };
  } catch {
    return { kind: "none" };
  }
}

export function getVideoPosterFallback(
  coverUrl: string,
  videoUrl: string
): string {
  if (coverUrl && isSafeUrl(coverUrl)) return normalizeImageUrl(coverUrl);
  const parsed = parseVideoSource(videoUrl);
  if (parsed.kind === "youtube") return parsed.thumbnailUrl;
  return "";
}

export function isGooglePhotosShareUrl(rawUrl?: string | null): boolean {
  const url = (rawUrl || "").trim();
  if (!url || !isSafeUrl(url)) return false;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    return host === "photos.app.goo.gl" || host === "photos.google.com";
  } catch {
    return false;
  }
}

export function normalizeImageUrl(rawUrl?: string | null): string {
  const url = (rawUrl || "").trim();
  if (!url || !isSafeUrl(url)) return url;
  if (url.startsWith("/")) return url;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    // Google Drive image share links -> direct high-res thumbnail URL
    if (host === "drive.google.com") {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const id = fileMatch?.[1] || parsed.searchParams.get("id") || "";
      if (/^[a-zA-Z0-9_-]{10,}$/.test(id)) {
        return `https://drive.google.com/thumbnail?id=${id}&sz=w1600`;
      }
    }

    return url;
  } catch {
    return url;
  }
}

export function aspectRatioClass(aspect?: VideoAspect): string {
  switch (aspect) {
    case "9:16":
      return "aspect-[9/16]";
    case "4:3":
      return "aspect-[4/3]";
    case "1:1":
      return "aspect-square";
    case "21:9":
      return "aspect-[21/9]";
    case "16:9":
    default:
      return "aspect-video";
  }
}

export function categoryLabel(category: ItemCategory): string {
  switch (category) {
    case "work":
      return "Work";
    case "project":
      return "Project";
    case "video":
      return "Side Quest";
    case "achievement":
      return "Competition";
    case "certificate":
      return "Certificate";
  }
}

export function categoryPluralLabel(category: ItemCategory): string {
  switch (category) {
    case "work":
      return "Works";
    case "project":
      return "Projects";
    case "video":
      return "Side Quests";
    case "achievement":
      return "Achievements";
    case "certificate":
      return "Certificates";
  }
}

export function projectStatusMeta(status?: string): {
  label: string;
  tone: string;
} {
  switch (status) {
    case "in_progress":
      return {
        label: "In Progress",
        tone: "border-amber-400/30 bg-amber-400/10 text-amber-200",
      };
    case "open_source":
      return {
        label: "Open Source",
        tone: "border-sky-400/30 bg-sky-400/10 text-sky-200",
      };
    case "archived":
      return {
        label: "Archived",
        tone: "border-white/15 bg-white/5 text-zinc-300",
      };
    case "live":
    default:
      return {
        label: "Live",
        tone: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
      };
  }
}
