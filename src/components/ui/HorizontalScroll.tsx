"use client";

import { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";
import type { PortfolioItem } from "@/lib/types";
import { EASE } from "@/components/animations";

interface HorizontalScrollProps {
  items: PortfolioItem[];
  heading: string;
  eyebrow: string;
  className?: string;
  onSelectItem?: (item: PortfolioItem, sourceEl: HTMLElement | null) => void;
  activeItemId?: string | null;
}

export function HorizontalScroll({
  items,
  heading,
  eyebrow,
  className,
  onSelectItem,
  activeItemId,
}: HorizontalScrollProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Track actual horizontal scroll for the progress indicator
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      const current = track.scrollLeft;
      setScrollProgress(maxScroll > 0 ? current / maxScroll : 0);
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (maxScroll <= 0) return;
      const atStart = track.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = track.scrollLeft >= maxScroll - 1 && e.deltaY > 0;
      if (!atStart && !atEnd) {
        e.preventDefault();
        track.scrollLeft += e.deltaY;
      }
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("wheel", onWheel);
    };
  }, []);

  return (
    <section
      id="horizontal"
      ref={containerRef}
      className={`relative scroll-mt-24 ${className || ""}`}
    >
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-white/8 pb-4 sm:mb-9 sm:pb-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#e8a855]">
            {eyebrow}
          </p>
          <h2 className="mt-2 font-display text-[2rem] leading-[1.08] sm:text-5xl font-semibold tracking-tight">
            {heading}
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500 sm:hidden">
          Swipe →
        </span>
      </div>

      {/* Horizontal snap track */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-[#0c0c10]/45 backdrop-blur-md p-4 pb-10 sm:p-8 sm:pb-12 shadow-[0_24px_70px_rgba(0,0,0,0.48)]">
        {/* Scrollable viewport container (no forced minWidth breaking mobile!) */}
        <div
          ref={trackRef}
          className="w-full overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex w-max items-stretch gap-4 sm:gap-7">
            {items.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: 18, scale: 0.96 }}
                whileInView={{ opacity: 1, x: 0, scale: 1 }}
                viewport={{ once: true, amount: "some" }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.06,
                  ease: EASE,
                }}
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.98 }}
                data-cursor="view"
                onClick={(e) => {
                  const media = e.currentTarget.querySelector<HTMLElement>("[data-magic-media]");
                  onSelectItem?.(item, media || e.currentTarget);
                }}
                className="flex w-[248px] sm:w-[310px] flex-col gap-3 shrink-0 snap-start cursor-pointer group"
              >
                <div
                  data-magic-media="true"
                  className={`relative w-full aspect-[4/5] rounded-2xl overflow-hidden border border-white/8 bg-black transition-opacity duration-200 ${
                    item.coverUrl ? "" : "bg-zinc-950"
                  } ${activeItemId === item.id ? "opacity-15" : "opacity-100"}`}
                >
                  {item.coverUrl ? (
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                    <h3 className="font-display text-base sm:text-lg font-semibold text-white truncate">
                      {item.title}
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-300 shrink-0">
                      {item.year}
                    </span>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 line-clamp-2 leading-relaxed group-hover:text-zinc-300 transition-colors">
                  {item.subtitle}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-auto">
                  {item.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-white/8 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400 group-hover:border-[#e8a855]/50 group-hover:text-[#f5c98a] transition-colors"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Scroll progress indicator */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 h-[2px] w-28 sm:w-[200px] rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#e8a855] to-[#f5c98a] transition-all duration-150"
            style={{ width: `${Math.max(12, scrollProgress * 100)}%` }}
          />
        </div>
      </div>
    </section>
  );
}
