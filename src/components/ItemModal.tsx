"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  Code2,
  Copy,
  ExternalLink,
  X,
} from "lucide-react";
import type { PortfolioItem } from "@/lib/types";
import {
  categoryLabel,
  getVideoPosterFallback,
  parseVideoSource,
  projectStatusMeta,
} from "@/lib/video";
import { MediaPlayer } from "./MediaPlayer";

interface ItemModalProps {
  item: PortfolioItem | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export function ItemModal({
  item,
  onClose,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}: ItemModalProps) {
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!item) return;
    setSelectedImage(getVideoPosterFallback(item.coverUrl, item.videoUrl));
    setCopied(false);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev && onPrev) onPrev();
      if (e.key === "ArrowRight" && hasNext && onNext) onNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [item, onClose, onPrev, onNext, hasPrev, hasNext]);

  const videoSource = item ? parseVideoSource(item.videoUrl) : { kind: "none" as const };
  const showVideo = item
    ? item.category === "video" || videoSource.kind !== "none"
    : false;
  const allImages = item
    ? Array.from(new Set([item.coverUrl, ...item.gallery].filter(Boolean)))
    : [];
  const statusMeta = projectStatusMeta(item?.projectStatus);

  const handleCopyLink = async () => {
    if (!item) return;
    try {
      const shareUrl = `${window.location.origin}/items/${item.slug}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="item-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
          onClick={onClose}
        >
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/12 bg-[#0c0c10] shadow-[0_30px_120px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
        {/* Top bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/8 bg-[#0c0c10]/90 px-5 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8a855]/30 bg-[#e8a855]/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f2c482]">
              {item.category === "achievement" && <Award className="h-3 w-3" />}
              {categoryLabel(item.category)}
            </span>
            {item.year && (
              <span className="font-mono text-[11px] text-zinc-400">
                {item.dateLabel || item.year}
              </span>
            )}
            {item.category === "project" && (
              <span
                className={`hidden sm:inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${statusMeta.tone}`}
              >
                {statusMeta.label}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {(hasPrev || hasNext) && (
              <>
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!hasPrev}
                  aria-label="Previous item"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-30"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!hasNext}
                  aria-label="Next item"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-30"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 px-3 text-xs text-zinc-300 transition hover:border-white/25 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Share
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-200 transition hover:border-[#e8a855]/40 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Media stage */}
        <div className="p-5 sm:p-7 space-y-6">
          {showVideo ? (
            <div
              className={
                item.videoAspect === "9:16"
                  ? "mx-auto max-w-[380px]"
                  : "w-full"
              }
            >
              <MediaPlayer
                videoUrl={item.videoUrl}
                posterUrl={getVideoPosterFallback(item.coverUrl, item.videoUrl)}
                title={item.title}
                aspect={item.videoAspect}
                autoPlay={videoSource.kind !== "none"}
              />
            </div>
          ) : selectedImage ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
                <img
                  src={selectedImage}
                  alt={item.title}
                  className="max-h-[60vh] w-full object-contain mx-auto"
                />
              </div>
              {allImages.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {allImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImage(imgUrl)}
                      className={`h-14 w-24 shrink-0 overflow-hidden rounded-lg border transition ${
                        selectedImage === imgUrl
                          ? "border-[#e8a855] ring-1 ring-[#e8a855]/50"
                          : "border-white/10 opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${item.title} frame ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {/* Content layout */}
          <div className="grid gap-8 lg:grid-cols-[1.55fr_1fr]">
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f4f3ef]">
                  {item.title}
                </h2>
                {item.subtitle && (
                  <p className="mt-2 text-base text-zinc-300 leading-relaxed">
                    {item.subtitle}
                  </p>
                )}
              </div>

              {item.description && (
                <div className="space-y-3 pt-1 text-sm sm:text-[15px] leading-relaxed text-zinc-400">
                  {item.description
                    .split(/\n{2,}/)
                    .filter(Boolean)
                    .map((paragraph, i) => (
                      <p key={i} className="whitespace-pre-line">
                        {paragraph}
                      </p>
                    ))}
                </div>
              )}

              {item.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Metadata sidebar */}
            <div className="space-y-4 rounded-xl border border-white/8 bg-white/[0.02] p-5 h-fit">
              <dl className="divide-y divide-white/8 text-sm">
                {item.client && (
                  <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      Client
                    </dt>
                    <dd className="text-right text-zinc-200">{item.client}</dd>
                  </div>
                )}
                {item.issuer && (
                  <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      Issuer
                    </dt>
                    <dd className="text-right text-zinc-200">{item.issuer}</dd>
                  </div>
                )}
                {item.role && (
                  <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      Role
                    </dt>
                    <dd className="text-right text-zinc-200">{item.role}</dd>
                  </div>
                )}
                {(item.dateLabel || item.year) && (
                  <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      Date
                    </dt>
                    <dd className="text-right font-mono text-xs text-zinc-200">
                      {item.dateLabel || item.year}
                    </dd>
                  </div>
                )}
                {item.videoDuration && (
                  <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      Runtime
                    </dt>
                    <dd className="text-right font-mono text-xs text-[#e8a855]">
                      {item.videoDuration}
                    </dd>
                  </div>
                )}
                {item.metrics && (
                  <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      Highlight
                    </dt>
                    <dd className="text-right text-zinc-200">{item.metrics}</dd>
                  </div>
                )}
              </dl>

              <div className="flex flex-col gap-2.5 pt-2">
                {item.externalUrl && (
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#e8a855] px-4 py-2.5 text-sm font-medium text-[#09090b] transition hover:bg-[#f2bb72]"
                  >
                    {item.category === "achievement"
                      ? "View Verification"
                      : "Open Live Link"}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                {item.repoUrl && (
                  <a
                    href={item.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/14 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:border-white/30 hover:bg-white/[0.08]"
                  >
                    <Code2 className="h-4 w-4" />
                    Source Code
                  </a>
                )}
                <Link
                  href={`/items/${item.slug}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-xs font-mono uppercase tracking-wider text-zinc-300 transition hover:border-[#e8a855]/35 hover:text-[#e8a855]"
                >
                  Open Page
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
