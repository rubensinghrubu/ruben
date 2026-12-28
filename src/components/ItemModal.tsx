"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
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
  FileText,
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

export interface ModalOrigin {
  rect: DOMRect;
  borderRadius: number;
  imageUrl?: string;
}

interface ItemModalProps {
  item: PortfolioItem | null;
  origin: ModalOrigin | null;
  getOriginForItem?: (itemId: string) => ModalOrigin | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  onActiveCardChange?: (active: boolean) => void;
}

const EASE_CURVE = "cubic-bezier(0.22, 1, 0.36, 1)";
const EASE_FRAMER = [0.22, 1, 0.36, 1] as const;

function isRectOnScreen(rect: DOMRect): boolean {
  return (
    rect.width > 20 &&
    rect.height > 20 &&
    rect.bottom > 0 &&
    rect.top < window.innerHeight &&
    rect.right > 0 &&
    rect.left < window.innerWidth
  );
}

export function ItemModal({
  item,
  origin,
  getOriginForItem,
  onClose,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
  onActiveCardChange,
}: ItemModalProps) {
  const [renderedItem, setRenderedItem] = useState<PortfolioItem | null>(item);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [mediaVisible, setMediaVisible] = useState(true);
  const [contentVisible, setContentVisible] = useState(false);
  const [backdropVisible, setBackdropVisible] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);

  const mediaSlotRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const flyRef = useRef<HTMLDivElement | null>(null);
  const flyImgRef = useRef<HTMLImageElement | null>(null);
  const activeAnimRef = useRef<Animation | null>(null);
  const prevItemIdRef = useRef<string | null>(null);
  const closingLockRef = useRef(false);

  const cancelFly = () => {
    if (activeAnimRef.current) {
      activeAnimRef.current.cancel();
      activeAnimRef.current = null;
    }
    if (flyRef.current) {
      flyRef.current.style.opacity = "0";
    }
  };

  // Trigger Magic Move opening flight when a new item arrives
  useLayoutEffect(() => {
    if (!item) {
      if (!closingLockRef.current) {
        setRenderedItem(null);
      }
      prevItemIdRef.current = null;
      return;
    }

    const wasClosed = prevItemIdRef.current === null;
    prevItemIdRef.current = item.id;
    closingLockRef.current = false;

    setRenderedItem(item);
    setSelectedImage(getVideoPosterFallback(item.coverUrl, item.videoUrl));
    setCopied(false);
    setIsClosing(false);

    if (!wasClosed) {
      // Switching Prev / Next inside already-open modal
      cancelFly();
      setMediaVisible(true);
      setContentVisible(true);
      setBackdropVisible(true);
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const flyEl = flyRef.current;
    const flyImg = flyImgRef.current;
    const posterUrl =
      origin?.imageUrl || getVideoPosterFallback(item.coverUrl, item.videoUrl);

    if (
      reducedMotion ||
      !origin ||
      !isRectOnScreen(origin.rect) ||
      !posterUrl ||
      !flyEl ||
      !flyImg
    ) {
      cancelFly();
      setBackdropVisible(true);
      setMediaVisible(true);
      setContentVisible(true);
      onActiveCardChange?.(true);
      return;
    }

    // Wait one micro-layout pass so target mediaSlotRef is positioned inside panel
    setBackdropVisible(true);
    setMediaVisible(false);
    setContentVisible(false);
    onActiveCardChange?.(true);

    flyImg.src = posterUrl;
    const targetEl = mediaSlotRef.current;
    if (!targetEl) {
      setMediaVisible(true);
      setContentVisible(true);
      return;
    }

    const targetRect = targetEl.getBoundingClientRect();
    const startRect = origin.rect;

    flyEl.style.left = `${startRect.left}px`;
    flyEl.style.top = `${startRect.top}px`;
    flyEl.style.width = `${startRect.width}px`;
    flyEl.style.height = `${startRect.height}px`;
    flyEl.style.borderRadius = `${origin.borderRadius}px`;
    flyEl.style.opacity = "1";
    flyEl.style.boxShadow = "0 20px 60px rgba(0, 0, 0, 0.55)";

    cancelFly();
    flyEl.style.opacity = "1";

    const anim = flyEl.animate(
      [
        {
          left: `${startRect.left}px`,
          top: `${startRect.top}px`,
          width: `${startRect.width}px`,
          height: `${startRect.height}px`,
          borderRadius: `${origin.borderRadius}px`,
          boxShadow: "0 18px 50px rgba(0, 0, 0, 0.45)",
        },
        {
          left: `${targetRect.left}px`,
          top: `${targetRect.top}px`,
          width: `${targetRect.width}px`,
          height: `${targetRect.height}px`,
          borderRadius: "12px",
          boxShadow: "0 32px 110px rgba(0, 0, 0, 0.85)",
        },
      ],
      {
        duration: 540,
        easing: EASE_CURVE,
        fill: "forwards",
      }
    );

    activeAnimRef.current = anim;

    // Reveal modal chrome & copy right as the image glides into its landing slot
    const revealTimer = window.setTimeout(() => {
      if (!closingLockRef.current) {
        setContentVisible(true);
      }
    }, 150);

    anim.onfinish = () => {
      if (closingLockRef.current) return;
      setMediaVisible(true);
      setContentVisible(true);
      // Crossfade flying clone off cleanly once real media is painted
      window.requestAnimationFrame(() => {
        if (!closingLockRef.current && flyEl) {
          flyEl.style.opacity = "0";
          anim.cancel();
          if (activeAnimRef.current === anim) {
            activeAnimRef.current = null;
          }
        }
      });
    };

    return () => {
      window.clearTimeout(revealTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);

  // Smooth Magic Move closing flight back into the card slot
  const handleRequestClose = useCallback(() => {
    if (closingLockRef.current || !renderedItem) return;
    closingLockRef.current = true;
    setIsClosing(true);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const destOrigin = getOriginForItem?.(renderedItem.id) || origin;
    const flyEl = flyRef.current;
    const flyImg = flyImgRef.current;
    const targetEl = mediaSlotRef.current;
    const posterUrl =
      destOrigin?.imageUrl ||
      selectedImage ||
      getVideoPosterFallback(renderedItem.coverUrl, renderedItem.videoUrl);

    if (
      reducedMotion ||
      !destOrigin ||
      !isRectOnScreen(destOrigin.rect) ||
      !targetEl ||
      !flyEl ||
      !flyImg ||
      !posterUrl
    ) {
      setContentVisible(false);
      setBackdropVisible(false);
      window.setTimeout(() => {
        cancelFly();
        onActiveCardChange?.(false);
        setRenderedItem(null);
        closingLockRef.current = false;
        onClose();
      }, 240);
      return;
    }

    const fromRect = targetEl.getBoundingClientRect();
    const toRect = destOrigin.rect;

    flyImg.src = posterUrl;
    flyEl.style.left = `${fromRect.left}px`;
    flyEl.style.top = `${fromRect.top}px`;
    flyEl.style.width = `${fromRect.width}px`;
    flyEl.style.height = `${fromRect.height}px`;
    flyEl.style.borderRadius = "12px";
    flyEl.style.opacity = "1";

    setMediaVisible(false);
    setContentVisible(false);
    setBackdropVisible(false);

    cancelFly();
    flyEl.style.opacity = "1";

    const anim = flyEl.animate(
      [
        {
          left: `${fromRect.left}px`,
          top: `${fromRect.top}px`,
          width: `${fromRect.width}px`,
          height: `${fromRect.height}px`,
          borderRadius: "12px",
          boxShadow: "0 30px 90px rgba(0, 0, 0, 0.78)",
        },
        {
          left: `${toRect.left}px`,
          top: `${toRect.top}px`,
          width: `${toRect.width}px`,
          height: `${toRect.height}px`,
          borderRadius: `${destOrigin.borderRadius}px`,
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
        },
      ],
      {
        duration: 430,
        easing: EASE_CURVE,
        fill: "forwards",
      }
    );

    activeAnimRef.current = anim;

    anim.onfinish = () => {
      onActiveCardChange?.(false);
      // Let source card reappear beneath before removing clone
      window.requestAnimationFrame(() => {
        if (flyEl) flyEl.style.opacity = "0";
        anim.cancel();
        activeAnimRef.current = null;
        setRenderedItem(null);
        closingLockRef.current = false;
        onClose();
      });
    };
  }, [renderedItem, getOriginForItem, origin, selectedImage, onClose, onActiveCardChange]);

  const handlePrevClick = useCallback(() => {
    if (!hasPrev || !onPrev) return;
    setDirection(-1);
    onPrev();
  }, [hasPrev, onPrev]);

  const handleNextClick = useCallback(() => {
    if (!hasNext || !onNext) return;
    setDirection(1);
    onNext();
  }, [hasNext, onNext]);

  // Body scroll lock & keyboard controls
  useEffect(() => {
    if (!renderedItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleRequestClose();
      if (e.key === "ArrowLeft" && hasPrev) handlePrevClick();
      if (e.key === "ArrowRight" && hasNext) handleNextClick();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [renderedItem, handleRequestClose, handlePrevClick, handleNextClick, hasPrev, hasNext]);

  if (!renderedItem) return null;

  const videoSource = parseVideoSource(renderedItem.videoUrl);
  const showVideo =
    renderedItem.category === "video" || videoSource.kind !== "none";
  const allImages = Array.from(
    new Set([renderedItem.coverUrl, ...renderedItem.gallery].filter(Boolean))
  );
  const statusMeta = projectStatusMeta(renderedItem.projectStatus);
  const hasMedia = showVideo || Boolean(selectedImage);

  const handleCopyLink = async () => {
    try {
      const shareUrl = `${window.location.origin}/items/${renderedItem.slug}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <>
      {/* Backdrop + modal shell */}
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 transition-[background-color,backdrop-filter,opacity] duration-[380ms] ease-out ${
          backdropVisible
            ? "bg-black/82 backdrop-blur-md opacity-100"
            : "bg-black/0 backdrop-blur-none opacity-0 pointer-events-none"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={renderedItem.title}
        onClick={handleRequestClose}
      >
        <motion.div
          ref={panelRef}
          initial={false}
          animate={{
            opacity: isClosing ? 0 : 1,
            scale: isClosing ? 0.97 : 1,
          }}
          transition={{ duration: isClosing ? 0.24 : 0.36, ease: EASE_FRAMER }}
          className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/12 bg-[#0b0b10]/96 shadow-[0_36px_140px_rgba(0,0,0,0.9)]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Sticky Top Bar */}
          <div
            className={`sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/8 bg-[#0b0b10]/90 px-5 py-3.5 backdrop-blur-md transition-opacity duration-300 ${
              contentVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8a855]/30 bg-[#e8a855]/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#f2c482]">
                {renderedItem.category === "achievement" ? (
                  <Award className="h-3 w-3" />
                ) : renderedItem.category === "certificate" ? (
                  <FileText className="h-3 w-3" />
                ) : null}
                {categoryLabel(renderedItem.category)}
              </span>
              {renderedItem.year && (
                <span className="font-mono text-[11px] text-zinc-400">
                  {renderedItem.dateLabel || renderedItem.year}
                </span>
              )}
              {renderedItem.category === "project" && (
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
                    onClick={handlePrevClick}
                    disabled={!hasPrev}
                    aria-label="Previous item"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-30"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextClick}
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
                onClick={handleRequestClose}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-200 transition hover:border-[#e8a855]/40 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Animated inner stage with directional Prev/Next transition */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={renderedItem.id}
              initial={{ opacity: mediaVisible ? 0 : 1, x: mediaVisible ? direction * 26 : 0 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -22 }}
              transition={{ duration: 0.28, ease: EASE_FRAMER }}
              className="p-5 sm:p-7 space-y-6"
            >
              {/* Media Stage — measured target rect for Magic Move landing */}
              {hasMedia && (
                <div className="space-y-3">
                  <div
                    ref={mediaSlotRef}
                    className={`overflow-hidden rounded-xl border border-white/10 bg-black transition-opacity duration-200 ${
                      renderedItem.videoAspect === "9:16" && showVideo
                        ? "mx-auto max-w-[380px]"
                        : "w-full"
                    } ${mediaVisible ? "opacity-100" : "opacity-0"}`}
                  >
                    {showVideo ? (
                      <MediaPlayer
                        videoUrl={renderedItem.videoUrl}
                        posterUrl={getVideoPosterFallback(
                          renderedItem.coverUrl,
                          renderedItem.videoUrl
                        )}
                        title={renderedItem.title}
                        aspect={renderedItem.videoAspect}
                        autoPlay={mediaVisible && videoSource.kind !== "none"}
                      />
                    ) : (
                      <div className="aspect-[16/9] max-h-[60vh] w-full bg-black flex items-center justify-center">
                        <img
                          src={selectedImage}
                          alt={renderedItem.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  {!showVideo && allImages.length > 1 && (
                    <div
                      className={`flex items-center gap-2 overflow-x-auto pb-1 transition-all duration-300 ${
                        contentVisible
                          ? "opacity-100 translate-y-0"
                          : "opacity-0 translate-y-2"
                      }`}
                    >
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
                            alt={`${renderedItem.title} frame ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Content glides up right as the flying image lands */}
              <motion.div
                initial={false}
                animate={{
                  opacity: contentVisible ? 1 : 0,
                  y: contentVisible ? 0 : 20,
                }}
                transition={{ duration: 0.4, ease: EASE_FRAMER }}
                className="grid gap-8 lg:grid-cols-[1.55fr_1fr]"
              >
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f4f3ef]">
                      {renderedItem.title}
                    </h2>
                    {renderedItem.subtitle && (
                      <p className="mt-2 text-base text-zinc-300 leading-relaxed">
                        {renderedItem.subtitle}
                      </p>
                    )}
                  </div>

                  {renderedItem.description && (
                    <div className="space-y-3 pt-1 text-sm sm:text-[15px] leading-relaxed text-zinc-400">
                      {renderedItem.description
                        .split(/\n{2,}/)
                        .filter(Boolean)
                        .map((paragraph, i) => (
                          <p key={i} className="whitespace-pre-line">
                            {paragraph}
                          </p>
                        ))}
                    </div>
                  )}

                  {renderedItem.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {renderedItem.tags.map((tag) => (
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
                    {renderedItem.client && (
                      <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                        <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                          Client
                        </dt>
                        <dd className="text-right text-zinc-200">
                          {renderedItem.client}
                        </dd>
                      </div>
                    )}
                    {renderedItem.issuer && (
                      <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                        <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                          Issuer
                        </dt>
                        <dd className="text-right text-zinc-200">
                          {renderedItem.issuer}
                        </dd>
                      </div>
                    )}
                    {renderedItem.role && (
                      <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                        <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                          Role
                        </dt>
                        <dd className="text-right text-zinc-200">
                          {renderedItem.role}
                        </dd>
                      </div>
                    )}
                    {(renderedItem.dateLabel || renderedItem.year) && (
                      <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                        <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                          Date
                        </dt>
                        <dd className="text-right font-mono text-xs text-zinc-200">
                          {renderedItem.dateLabel || renderedItem.year}
                        </dd>
                      </div>
                    )}
                    {renderedItem.videoDuration && (
                      <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                        <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                          Runtime
                        </dt>
                        <dd className="text-right font-mono text-xs text-[#e8a855]">
                          {renderedItem.videoDuration}
                        </dd>
                      </div>
                    )}
                    {renderedItem.metrics && (
                      <div className="flex justify-between gap-4 py-2.5 first:pt-0">
                        <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                          Highlight
                        </dt>
                        <dd className="text-right text-zinc-200">
                          {renderedItem.metrics}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex flex-col gap-2.5 pt-2">
                    {renderedItem.externalUrl &&
                      renderedItem.category !== "certificate" && (
                      <a
                        href={renderedItem.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#e8a855] px-4 py-2.5 text-sm font-medium text-[#09090b] transition hover:bg-[#f2bb72]"
                      >
                        {renderedItem.category === "achievement"
                          ? "View Verification"
                          : "Open Live Link"}
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    {renderedItem.repoUrl && (
                      <a
                        href={renderedItem.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/14 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-100 transition hover:border-white/30 hover:bg-white/[0.08]"
                      >
                        <Code2 className="h-4 w-4" />
                        Source Code
                      </a>
                    )}
                    <Link
                      href={`/items/${renderedItem.slug}`}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 px-4 py-2 text-xs font-mono uppercase tracking-wider text-zinc-300 transition hover:border-[#e8a855]/35 hover:text-[#e8a855]"
                    >
                      Open Page
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Hardware-accelerated Magic Move flying media clone */}
      <div
        ref={flyRef}
        aria-hidden="true"
        className="pointer-events-none fixed z-[70] overflow-hidden bg-black opacity-0 will-change-[left,top,width,height,border-radius]"
      >
        <img
          ref={flyImgRef}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>
    </>
  );
}
