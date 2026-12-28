"use client";

import { ExternalLink, Film } from "lucide-react";
import { aspectRatioClass, parseVideoSource } from "@/lib/video";
import type { VideoAspect } from "@/lib/types";

interface MediaPlayerProps {
  videoUrl?: string;
  posterUrl?: string;
  title: string;
  aspect?: VideoAspect;
  autoPlay?: boolean;
  className?: string;
}

export function MediaPlayer({
  videoUrl,
  posterUrl,
  title,
  aspect = "16:9",
  autoPlay = false,
  className = "",
}: MediaPlayerProps) {
  const source = parseVideoSource(videoUrl);
  const ratioClass = aspectRatioClass(aspect);

  if (source.kind === "file") {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-black border border-white/10 ${ratioClass} ${className}`}
      >
        <video
          src={source.src}
          poster={posterUrl || undefined}
          controls
          autoPlay={autoPlay}
          playsInline
          preload="metadata"
          className="h-full w-full object-contain bg-black"
        >
          Your browser does not support HTML5 video playback.
        </video>
      </div>
    );
  }

  if (source.kind === "youtube") {
    const src = autoPlay ? `${source.embedUrl}&autoplay=1` : source.embedUrl;
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-black border border-white/10 ${ratioClass} ${className}`}
      >
        <iframe
          src={src}
          title={title}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  if (source.kind === "vimeo") {
    const src = autoPlay ? `${source.embedUrl}&autoplay=1` : source.embedUrl;
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-black border border-white/10 ${ratioClass} ${className}`}
      >
        <iframe
          src={src}
          title={title}
          className="h-full w-full border-0"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  if (source.kind === "drive") {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-black border border-white/10 ${ratioClass} ${className}`}
      >
        <iframe
          src={source.embedUrl}
          title={title}
          className="h-full w-full border-0"
          allow="autoplay; fullscreen"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  if (source.kind === "instagram") {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-black border border-white/10 min-h-[460px] ${className}`}
      >
        <iframe
          src={source.embedUrl}
          title={title}
          className="h-[520px] w-full border-0"
          allow="encrypted-media"
          loading="lazy"
        />
      </div>
    );
  }

  if (source.kind === "external") {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-[#0d0d11] border border-white/10 ${ratioClass} flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        {posterUrl && (
          <img
            src={posterUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div className="relative z-10 flex flex-col items-center gap-3">
          <Film className="h-9 w-9 text-[#e8a855]" />
          <p className="text-sm text-zinc-200 max-w-sm">
            This video is hosted externally. Open it in a new tab to watch.
          </p>
          <a
            href={source.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#e8a855] px-5 py-2.5 text-sm font-medium text-[#09090b] transition hover:bg-[#f2bb72]"
          >
            Watch External Video
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl bg-[#0d0d11] border border-white/10 ${ratioClass} flex items-center justify-center ${className}`}
    >
      {posterUrl ? (
        <>
          <img
            src={posterUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/50 backdrop-blur-sm mb-3">
              <Film className="h-5 w-5 text-[#e8a855]" />
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-300">
              Still Preview
            </p>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-2 text-zinc-500 p-6 text-center">
          <Film className="h-8 w-8" />
          <p className="text-xs">No video source attached yet.</p>
        </div>
      )}
    </div>
  );
}
