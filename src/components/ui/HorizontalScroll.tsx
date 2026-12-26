"use client";

import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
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

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Spring-smoothed vertical scroll progress for the pinned scroll effect
  const smooth = useSpring(scrollYProgress, {
    stiffness: 300,
    damping: 30,
  });

  // Translate the track left as you scroll down the page
  const x = useTransform(smooth, [0, 1], [0, -(Math.max(items.length - 1, 0)) * 30]);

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
      className={`relative scroll-mt-28 py-24 sm:py-32 ${className}`}
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-10 border-b border-white/8 pb-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#e8a855]">
              {eyebrow}
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight">
              {heading}
            </h2>
          </div>
        </div>

        {/* Pinned horizontal track */}
        <motion.div
          style={{ x }}
          className="relative h-[560px] sm:h-[660px] overflow-hidden rounded-3xl border border-white/10 bg-[#0c0c10]/55 backdrop-blur-md p-8 sm:p-12 shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
        >
          {/* Inner scrollable track with snap points */}
          <div
            ref={trackRef}
            className="flex h-full items-start gap-6 sm:gap-8 px-2 overflow-x-auto scroll-snap-x scrollbar-hidden -mt-6 sm:-mt-8"
            style={{
              // Make the track wide enough for snap alignment
              minWidth: `${items.length * 340}px`,
            }}
          >
            {items.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: 20, scale: 0.94 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 1,
                }}
                transition={{
                  duration: 0.6,
                  delay: idx * 0.08,
                  ease: EASE,
                }}
                whileHover={{ scale: 1.03, y: -10 }}
                whileTap={{ scale: 0.97 }}
                data-cursor="view"
                onClick={(e) => {
                  const media = e.currentTarget.querySelector<HTMLElement>("[data-magic-media]");
                  onSelectItem?.(item, media || e.currentTarget);
                }}
                className="flex w-[280px] sm:w-[340px] flex-col gap-3 shrink-0 scroll-snap-center cursor-pointer group"
              >
                <div
                  data-magic-media="true"
                  className={`relative w-full aspect-[4/5] rounded-2xl overflow-hidden border border-white/8 bg-black group transition-opacity duration-200 ${
                    item.coverUrl ? "" : "bg-zinc-950"
                  } ${activeItemId === item.id ? "opacity-15" : "opacity-100"}`}
                >
                  {item.coverUrl ? (
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                    <h3 className="font-display text-lg font-semibold text-white truncate">
                      {item.title}
                    </h3>
                    <span className="font-mono text-[10px] text-zinc-300">
                      {item.year}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-zinc-400 line-clamp-2 leading-relaxed group-hover:text-zinc-300 transition-colors">
                  {item.subtitle}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-1">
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
            {/* Spacer for final snap point */}
            <div className="w-[40px] sm:w-[60px] shrink-0" />
          </div>

          {/* Scroll progress indicator */}
          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 h-[2px] w-full sm:w-[200px] rounded-full bg-white/10 overflow-hidden"
          >
            <div
              className="h-full bg-gradient-to-r from-[#e8a855] to-[#f5c98a] transition-all duration-300"
              style={{ width: `${scrollProgress * 100}%` }}
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
