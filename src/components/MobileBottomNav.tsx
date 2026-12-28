"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Film,
  FolderGit2,
  Home,
  Mail,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";

export type MobileNavIconKey =
  | "home"
  | "projects"
  | "achievements"
  | "works"
  | "videos"
  | "about"
  | "contact";

export interface MobileNavItem {
  href: string;
  id: string;
  label: string;
  icon: MobileNavIconKey;
}

const ICONS: Record<
  MobileNavIconKey,
  React.ComponentType<{ className?: string }>
> = {
  home: Home,
  projects: FolderGit2,
  achievements: Trophy,
  works: Sparkles,
  videos: Film,
  about: User,
  contact: Mail,
};

export function MobileBottomNav({ items }: { items: MobileNavItem[] }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id || "top");
  const navRef = useRef<HTMLDivElement | null>(null);
  const lockRef = useRef<{ id: string; until: number } | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (items.length === 0) return;

    const clearLock = () => {
      lockRef.current = null;
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };

    const computeActive = () => {
      const lock = lockRef.current;
      if (lock) {
        if (Date.now() < lock.until) {
          // Keep the tapped destination active while smooth-scrolling settles
          if (settleTimerRef.current !== null) {
            window.clearTimeout(settleTimerRef.current);
          }
          settleTimerRef.current = window.setTimeout(clearLock, 160);
          return;
        }
        clearLock();
      }

      const marker = window.scrollY + window.innerHeight * 0.36;
      const nearBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 40;

      let current = items[0].id;
      if (nearBottom) {
        current = items[items.length - 1].id;
      } else {
        for (const item of items) {
          const el = document.getElementById(item.id);
          if (!el) continue;
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (top <= marker) {
            current = item.id;
          }
        }
      }

      setActiveId((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        computeActive();
      });
    };

    const onUserScrollIntent = (e: Event) => {
      if (navRef.current && e.target instanceof Node && navRef.current.contains(e.target)) {
        return;
      }
      if (lockRef.current) {
        clearLock();
      }
    };

    computeActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("scrollend", clearLock, { passive: true });
    window.addEventListener("touchstart", onUserScrollIntent, { passive: true });
    window.addEventListener("wheel", onUserScrollIntent, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scrollend", clearLock);
      window.removeEventListener("touchstart", onUserScrollIntent);
      window.removeEventListener("wheel", onUserScrollIntent);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      clearLock();
    };
  }, [items]);

  if (items.length === 0) return null;

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );

  const handleSelect = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: MobileNavItem
  ) => {
    e.preventDefault();
    setActiveId(item.id);
    lockRef.current = { id: item.id, until: Date.now() + 1200 };
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      lockRef.current = null;
      settleTimerRef.current = null;
    }, 900);

    if (item.id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const target = document.getElementById(item.id);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    if (window.location.hash !== item.href) {
      window.history.replaceState(null, "", item.href);
    }
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="pointer-events-none fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] inset-x-0 z-40 flex justify-center px-3 md:hidden"
    >
      <div
        ref={navRef}
        className="pointer-events-auto relative grid w-full max-w-[364px] items-center rounded-full border border-white/14 bg-[#0b0b10]/90 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.82),0_0_0_1px_rgba(255,255,255,0.04)_inset] backdrop-blur-2xl"
        style={{
          gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
        }}
      >
        {/* Fixed-track GPU sliding capsule — immune to scroll & resize shifts */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5"
        >
          <motion.div
            initial={false}
            animate={{ x: `${activeIndex * 100}%` }}
            transition={{
              type: "spring",
              stiffness: 420,
              damping: 34,
              mass: 0.72,
            }}
            style={{ width: `${100 / items.length}%` }}
            className="h-full rounded-full bg-[#e8a855] shadow-[0_4px_18px_rgba(232,168,85,0.42)] will-change-transform"
          />
        </div>

        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const isActive = items[activeIndex]?.id === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => handleSelect(e, item)}
              aria-label={item.label}
              aria-current={isActive ? "location" : undefined}
              className={`relative z-10 flex h-[46px] flex-col items-center justify-center gap-0.5 rounded-full select-none [-webkit-tap-highlight-color:transparent] transition-colors duration-200 ${
                isActive
                  ? "text-[#070709]"
                  : "text-zinc-400 active:text-zinc-100"
              }`}
            >
              <Icon className="h-[16px] w-[16px] shrink-0" />
              <span className="max-w-full truncate px-0.5 font-sans text-[9.5px] font-medium leading-none tracking-[0.01em]">
                {item.label}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
