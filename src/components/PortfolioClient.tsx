"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowUpRight,
  Award,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  Film,
  Mail,
  Play,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import type { PortfolioItem, SiteProfile } from "@/lib/types";
import {
  aspectRatioClass,
  getVideoPosterFallback,
  parseVideoSource,
  projectStatusMeta,
} from "@/lib/video";
import { AnimatedBackdrop } from "./AnimatedBackdrop";
import { MobileBottomNav, type MobileNavItem } from "./MobileBottomNav";
import { Cursor } from "./ui/Cursor";
import { LoadingScreen } from "./ui/LoadingScreen";
import { HorizontalScroll } from "./ui/HorizontalScroll";
import { ItemModal, type ModalOrigin } from "./ItemModal";
import { MediaPlayer } from "./MediaPlayer";
import { SpotlightCard } from "./SpotlightCard";
import { Typewriter } from "./ui/Typewriter";
import { EASE, fadeInUp } from "./animations";

interface PortfolioClientProps {
  profile: SiteProfile;
  items: PortfolioItem[];
}

function SideQuestCard({
  item,
  delay,
  lifted,
  registerMediaRef,
  onSelect,
}: {
  item: PortfolioItem;
  delay: number;
  lifted: boolean;
  registerMediaRef: (el: HTMLElement | null) => void;
  onSelect: (item: PortfolioItem, sourceEl: HTMLElement | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const parsed = parseVideoSource(item.videoUrl);
  const poster = getVideoPosterFallback(item.coverUrl, item.videoUrl);
  const isVertical = item.videoAspect === "9:16";

  const handleEnter = () => {
    if (videoRef.current) videoRef.current.play().catch(() => undefined);
  };
  const handleLeave = () => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  return (
    <SpotlightCard delay={delay} className="h-full">
      <button
        type="button"
        data-cursor="play"
        onClick={() => onSelect(item, mediaRef.current)}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        className="w-full h-full flex flex-col text-left"
      >
        <div
          ref={(el) => {
            mediaRef.current = el;
            registerMediaRef(el);
          }}
          className={`relative w-full h-full overflow-hidden bg-black transition-opacity duration-200 ${
            lifted ? "opacity-15" : "opacity-100"
          } ${
            isVertical
              ? "aspect-[4/5] max-h-[440px] md:max-h-none md:aspect-auto md:min-h-[360px]"
              : "aspect-video md:min-h-[360px]"
          }`}
        >
          {poster ? (
            <img
              src={poster}
              alt={item.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105 group-hover:opacity-90"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-zinc-950 text-zinc-600">
              <Film className="h-8 w-8" />
            </div>
          )}

          {parsed.kind === "file" && (
            <video
              ref={videoRef}
              src={parsed.src}
              muted
              loop
              playsInline
              preload="none"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

          {item.videoDuration && (
            <span className="absolute top-3 right-3 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 font-mono text-[10px] text-[#f5c98a] backdrop-blur-md">
              {item.videoDuration}
            </span>
          )}

          <div className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur-md transition duration-300 group-hover:scale-110 group-hover:border-[#e8a855] group-hover:bg-[#e8a855] group-hover:text-[#070709]">
              <Play className="h-4 w-4 fill-current ml-0.5" />
            </span>
          </div>

          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
            <h3 className="font-display text-base font-medium text-white truncate">
              {item.title}
            </h3>
            <span className="font-mono text-[10px] text-zinc-400 shrink-0">
              {item.year}
            </span>
          </div>
        </div>
      </button>
    </SpotlightCard>
  );
}

const CREATIVE_SKILL_RE =
  /(davinci|resolve|premiere|after\s*effects|photoshop|lightroom|photo|video|film|color|grad|edit|cinema|sound|blender)/i;

function splitBioLead(bio: string): { lead: string; rest: string } {
  const trimmed = bio.trim();
  const match = trimmed.match(/^(.+?[.!?])(?:\s+([\s\S]+))?$/);
  if (match && match[1]) {
    return { lead: match[1].trim(), rest: (match[2] || "").trim() };
  }
  return { lead: trimmed, rest: "" };
}

export function PortfolioClient({ profile, items }: PortfolioClientProps) {
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [hasFilteredProjects, setHasFilteredProjects] = useState(false);
  const [recognitionTab, setRecognitionTab] = useState<"achievements" | "certificates">("achievements");
  const [modalList, setModalList] = useState<PortfolioItem[]>([]);
  const [modalIndex, setModalIndex] = useState<number>(-1);
  const [modalOrigin, setModalOrigin] = useState<ModalOrigin | null>(null);
  const [modalSourceGroup, setModalSourceGroup] = useState<string>("grid");
  const [liftedItemId, setLiftedItemId] = useState<string | null>(null);
  const mediaRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [showreelOpen, setShowreelOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const lastScrollY = useRef(0);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: pageProgress } = useScroll();
  const smoothProgress = useSpring(pageProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const portraitY = useTransform(heroScroll, [0, 1], [0, 72]);
  const portraitScale = useTransform(heroScroll, [0, 1], [1, 1.06]);
  const portraitOpacity = useTransform(heroScroll, [0, 0.92], [1, 0.18]);
  const heroTextY = useTransform(heroScroll, [0, 1], [0, 38]);

  // Navbar: blur on scroll, auto-hide when scrolling down, show when scrolling up
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setNavScrolled(y > 24);
      if (y > lastScrollY.current && y > 60 && navVisible) {
        setNavVisible(false);
      } else if (y < lastScrollY.current && !navVisible) {
        setNavVisible(true);
      }
      lastScrollY.current = y > 0 ? y : 0;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [navVisible]);

  const projects = useMemo(
    () => items.filter((i) => i.category === "project"),
    [items]
  );
  const achievements = useMemo(
    () => items.filter((i) => i.category === "achievement"),
    [items]
  );
  const certificates = useMemo(
    () => items.filter((i) => i.category === "certificate"),
    [items]
  );
  const works = useMemo(
    () => items.filter((i) => i.category === "work"),
    [items]
  );
  const videos = useMemo(
    () => items.filter((i) => i.category === "video"),
    [items]
  );

  const projectFilters = useMemo(() => {
    const present = new Set(projects.map((p) => p.projectStatus));
    const list: Array<{ id: string; label: string }> = [
      { id: "all", label: "All" },
    ];
    if (present.has("live")) list.push({ id: "live", label: "Live" });
    if (present.has("open_source"))
      list.push({ id: "open_source", label: "Open Source" });
    if (present.has("in_progress"))
      list.push({ id: "in_progress", label: "Prototype" });
    return list;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (projectFilter === "all") return projects;
    return projects.filter((p) => p.projectStatus === projectFilter);
  }, [projects, projectFilter]);

  const registerMediaRef = (group: string, id: string) => (el: HTMLElement | null) => {
    const key = `${group}:${id}`;
    if (el) {
      mediaRefs.current.set(key, el);
    } else {
      mediaRefs.current.delete(key);
    }
  };

  const buildOrigin = (
    el: HTMLElement | null | undefined,
    item: PortfolioItem,
    radius = 16
  ): ModalOrigin | null => {
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const computedRadius = Number.parseFloat(
      window.getComputedStyle(el).borderRadius || String(radius)
    );
    return {
      rect,
      borderRadius: Number.isFinite(computedRadius) ? computedRadius : radius,
      imageUrl: getVideoPosterFallback(item.coverUrl, item.videoUrl),
    };
  };

  const openModal = (
    list: PortfolioItem[],
    item: PortfolioItem,
    sourceEl?: HTMLElement | null,
    group = "grid"
  ) => {
    const el = sourceEl || mediaRefs.current.get(`${group}:${item.id}`) || null;
    const nextOrigin =
      group === "achievements"
        ? null
        : buildOrigin(el, item, group === "featured" ? 16 : 12);
    const idx = list.findIndex((i) => i.id === item.id);
    setModalSourceGroup(group);
    setModalOrigin(nextOrigin);
    setModalList(list);
    setModalIndex(idx >= 0 ? idx : 0);
  };

  const getOriginForItem = (itemId: string): ModalOrigin | null => {
    if (modalSourceGroup === "achievements") return null;
    const targetItem = modalList.find((i) => i.id === itemId);
    if (!targetItem) return null;
    const el =
      mediaRefs.current.get(`${modalSourceGroup}:${itemId}`) ||
      mediaRefs.current.get(`projects:${itemId}`) ||
      null;
    return buildOrigin(el, targetItem, modalSourceGroup === "featured" ? 16 : 12);
  };

  const activeModalItem =
    modalIndex >= 0 && modalIndex < modalList.length
      ? modalList[modalIndex]
      : null;

  const navLinks = useMemo(() => {
    const links: Array<{ href: string; label: string }> = [];
    if (profile.sections.projects && projects.length > 0) {
      links.push({ href: "#projects", label: "Projects" });
    }
    if (
      (profile.sections.achievements && achievements.length > 0) ||
      (profile.sections.certificates && certificates.length > 0)
    ) {
      links.push({ href: "#achievements", label: "Achievements" });
    }
    if (profile.sections.works && works.length > 0) {
      links.push({ href: "#works", label: "Works" });
    }
    if (profile.sections.videos && videos.length > 0) {
      links.push({ href: "#side-quests", label: "Side Quests" });
    }
    if (profile.sections.about) {
      links.push({ href: "#about", label: "About" });
    }
    if (profile.sections.contact) {
      links.push({ href: "#contact", label: "Contact" });
    }
    return links;
  }, [
    profile.sections,
    projects.length,
    achievements.length,
    certificates.length,
    works.length,
    videos.length,
  ]);

  const mobileDockItems = useMemo<MobileNavItem[]>(() => {
    const list: MobileNavItem[] = [
      { href: "#top", id: "top", label: "Home", icon: "home" },
    ];
    if (profile.sections.projects && projects.length > 0) {
      list.push({
        href: "#projects",
        id: "projects",
        label: "Projects",
        icon: "projects",
      });
    }
    if (
      (profile.sections.achievements && achievements.length > 0) ||
      (profile.sections.certificates && certificates.length > 0)
    ) {
      list.push({
        href: "#achievements",
        id: "achievements",
        label: "Awards",
        icon: "achievements",
      });
    }
    if (profile.sections.works && works.length > 0) {
      list.push({
        href: "#works",
        id: "works",
        label: "Works",
        icon: "works",
      });
    }
    if (profile.sections.videos && videos.length > 0) {
      list.push({
        href: "#side-quests",
        id: "side-quests",
        label: "Edits",
        icon: "videos",
      });
    }
    if (profile.sections.about) {
      list.push({
        href: "#about",
        id: "about",
        label: "About",
        icon: "about",
      });
    }
    if (profile.sections.contact) {
      list.push({
        href: "#contact",
        id: "contact",
        label: "Contact",
        icon: "contact",
      });
    }
    return list;
  }, [
    profile.sections,
    projects.length,
    achievements.length,
    certificates.length,
    works.length,
    videos.length,
  ]);

  const handleCopyEmail = async () => {
    if (!profile.email) return;
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const showreelPoster =
    profile.showreelPosterUrl ||
    getVideoPosterFallback(videos[0]?.coverUrl || "", profile.showreelUrl);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#070709] text-[#f4f3ef]">
        {/* Pure black obsidian + interactive flashlight-reveal backdrop */}
        <AnimatedBackdrop />

        {/* Page loading screen */}
        <LoadingScreen profile={profile} />

        {/* Precision spring-delayed magnetic cursor */}
        <Cursor />

        {/* Subtle scroll progress hairline */}
        <motion.div
          style={{ scaleX: smoothProgress }}
          className="fixed top-0 left-0 right-0 z-50 h-[2px] origin-left bg-gradient-to-r from-[#e8a855]/30 via-[#e8a855] to-[#f5c98a]"
        />

        {/* Desktop Floating Glass Navbar (md+) */}
        <motion.header
          initial={{ y: -120, opacity: 0 }}
          animate={{
            y: navVisible ? 0 : -120,
            opacity: navVisible ? 1 : 0,
          }}
          transition={{ duration: 0.35, ease: EASE }}
          className={`hidden md:block fixed top-0 left-0 right-0 z-40 px-6 pt-4 transition-all duration-300 ${navScrolled ? "shadow-[0_20px_60px_rgba(0,0,0,0.6)]" : "shadow-[0_14px_44px_rgba(0,0,0,0.45)]"}`}
        >
          <div
            className={`mx-auto flex max-w-6xl items-center justify-between rounded-full px-5 py-3 transition-all duration-300 ${navScrolled ? "glass-surface backdrop-blur-2xl border-white/12" : "glass-surface"}`}
          >
            <a
              href="#top"
              className="flex items-center gap-2 font-display text-sm font-bold tracking-[0.18em] text-[#f4f3ef]"
            >
              <span>{profile.brandName}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#e8a855]" />
            </a>

            <nav className="flex items-center gap-7">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  data-cursor="grow"
                  className="text-xs font-medium tracking-wide text-zinc-400 transition hover:text-[#f4f3ef]"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              {profile.sections.contact && (
                <a
                  href="#contact"
                  className="inline-flex items-center gap-1 rounded-full bg-[#f4f3ef] px-4 py-1.5 text-xs font-semibold text-[#070709] transition hover:bg-[#e8a855]"
                >
                  Contact
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </motion.header>

        {/* Minimal Mobile Top Wordmark */}
        <div className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-5 pt-4 md:hidden pointer-events-none">
          <a
            href="#top"
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#09090d]/85 px-3.5 py-1.5 font-display text-xs font-bold tracking-[0.18em] text-[#f4f3ef] backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
          >
            <span>{profile.brandName}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#e8a855]" />
          </a>
        </div>

        {/* Floating Bottom Glass Dock Navbar (Mobile only) */}
        <MobileBottomNav items={mobileDockItems} />

        {/* Full-Height Hero — stacked portrait+copy on mobile, side-by-side blended on desktop */}
        <section
          id="top"
          ref={heroRef}
          className="relative z-10 flex flex-col justify-end md:flex-row md:items-center min-h-[100svh] md:min-h-screen overflow-hidden pt-10 pb-24 md:pt-24 md:pb-16"
        >
          {/* Blended Portrait Layer */}
          {profile.portraitUrl && (
            <motion.div
              style={{
                y: portraitY,
                scale: portraitScale,
                opacity: portraitOpacity,
              }}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.15, ease: EASE }}
              className="pointer-events-none relative w-full h-[50svh] min-h-[310px] max-h-[450px] px-2 flex items-end justify-center md:px-0 md:absolute md:inset-y-0 md:right-0 md:w-[62%] lg:w-[56%] md:h-auto md:max-h-none md:min-h-0 md:justify-end"
            >
              {/* Soft warm halo directly behind the silhouette */}
              <div
                aria-hidden="true"
                className="absolute right-1/2 translate-x-1/2 top-[12%] h-[280px] w-[280px] md:right-[10%] md:translate-x-0 md:top-[18%] md:h-[420px] md:w-[420px] rounded-full bg-[radial-gradient(circle,rgba(232,168,85,0.16)_0%,rgba(232,168,85,0.02)_52%,transparent_72%)] blur-3xl"
              />

              <div className="relative h-full md:h-[82vh] lg:h-[90vh] w-full max-w-[420px] md:max-w-[780px] hero-portrait-mask flex items-end justify-center md:justify-end md:pr-4 lg:pr-10">
                <img
                  src={profile.portraitUrl}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain object-bottom md:object-right-bottom filter contrast-[1.06] brightness-[0.86] saturate-[0.84] drop-shadow-[0_18px_40px_rgba(0,0,0,0.65)]"
                />
              </div>
            </motion.div>
          )}

          {/* Ultra-light readability veil so background glow breathes clearly */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute inset-0 bg-gradient-to-r from-[#060608]/32 via-transparent to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 md:h-24 bg-gradient-to-t from-[#060608]/28 to-transparent"
          />

          <motion.div
            style={{ y: heroTextY }}
            className="relative z-10 -mt-16 sm:-mt-12 md:mt-0 mx-auto w-full max-w-6xl px-5 sm:px-6"
          >
            <div className="max-w-xl space-y-4 md:space-y-6">
              {profile.availabilityEnabled && profile.availabilityText && (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-black/35 px-3 py-1 backdrop-blur-md"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 status-pulse" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-300">
                    {profile.availabilityText}
                  </span>
                </motion.div>
              )}

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.16, ease: EASE }}
                className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#e8a855]"
              >
                <Typewriter text={profile.eyebrow} speed={35} delay={80} />
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.78, delay: 0.24, ease: EASE }}
                className="font-display text-[2.65rem] leading-[0.98] sm:text-6xl md:text-7xl font-semibold tracking-[-0.035em] text-[#f4f3ef]"
              >
                {profile.heroHeadline}
                <br />
                {profile.heroAccent && (
                  <span className="font-serif italic font-normal text-[#f2c482] tracking-normal">
                    {profile.heroAccent}
                  </span>
                )}
              </motion.h1>

              {profile.heroSubheadline && (
                <motion.p
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.34, ease: EASE }}
                  className="text-sm sm:text-lg text-zinc-400 font-light tracking-wide leading-relaxed"
                >
                  {profile.heroSubheadline}
                </motion.p>
              )}

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.44, ease: EASE }}
                className="flex items-center gap-2.5 sm:gap-3 pt-1 md:pt-2"
              >
                <a
                  href="#projects"
                  data-cursor="grow"
                  className="btn-sheen flex-1 sm:flex-none whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-full bg-[#e8a855] px-4 sm:px-6 py-2.5 sm:py-3 text-[13px] sm:text-sm font-semibold text-[#070709] transition hover:bg-[#f5c98a] shadow-[0_12px_36px_-10px_rgba(232,168,85,0.55)]"
                >
                  Projects
                  <ArrowUpRight className="h-4 w-4 shrink-0" />
                </a>
                {((profile.sections.achievements && achievements.length > 0) ||
                  (profile.sections.certificates && certificates.length > 0)) && (
                  <a
                    href="#achievements"
                    data-cursor="grow"
                    className="flex-1 sm:flex-none whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-full border border-white/14 bg-black/30 px-4 sm:px-5 py-2.5 sm:py-3 text-[13px] sm:text-sm font-medium text-zinc-200 backdrop-blur-md transition hover:border-[#e8a855]/45 hover:text-white"
                  >
                    <Trophy className="h-4 w-4 shrink-0 text-[#e8a855]" />
                    Achievements
                  </a>
                )}
              </motion.div>

              {/* Minimal stats strip */}
              {profile.stats.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.56, ease: EASE }}
                  className="grid grid-cols-3 gap-4 sm:flex sm:flex-wrap sm:items-center sm:gap-8 pt-5 md:pt-6 border-t border-white/8 max-w-md"
                >
                  {profile.stats.slice(0, 3).map((stat) => (
                    <div key={stat.id}>
                      <p className="font-display text-xl sm:text-2xl font-semibold text-[#f4f3ef]">
                        {stat.value}
                      </p>
                      <p className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.16em] text-zinc-500">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </motion.div>
              )}
            </div>
          </motion.div>
        </section>

        <main className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6 space-y-20 sm:space-y-28 lg:space-y-36 pb-16 md:pb-24">
          {/* 01 / Projects (Primary — Websites, Apps, Prototypes) */}
          {profile.sections.projects && projects.length > 0 && (
            <section id="projects" className="scroll-mt-28 space-y-6 sm:space-y-9">
              <motion.div
                variants={fadeInUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.65, ease: EASE }}
                className="flex flex-col gap-4 sm:gap-5 sm:flex-row sm:items-end sm:justify-between border-b border-white/8 pb-4 sm:pb-5"
              >
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#e8a855]">
                    01 · Selected Builds
                  </p>
                  <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight">
                    Projects{" "}
                    <span className="font-serif italic font-normal text-[#f2c482]">
                      &amp; Prototypes
                    </span>
                  </h2>
                </div>

                {projectFilters.length > 2 && (
                  <div className="inline-flex w-fit max-w-full self-start sm:self-auto items-center gap-0.5 sm:gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-full border border-white/10 bg-white/[0.02] p-1">
                    {projectFilters.map((tab) => {
                      const active = projectFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setHasFilteredProjects(true);
                            setProjectFilter(tab.id);
                          }}
                          className={`relative shrink-0 whitespace-nowrap rounded-full px-3 sm:px-3.5 py-1.5 font-mono text-[10.5px] sm:text-[11px] transition ${
                            active
                              ? "text-[#070709] font-medium"
                              : "text-zinc-400 hover:text-zinc-100"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="project-filter-pill"
                              transition={{
                                type: "spring",
                                stiffness: 360,
                                damping: 32,
                              }}
                              className="absolute inset-0 rounded-full bg-[#e8a855]"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </motion.div>

              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredProjects.map((item, idx) => {
                  const statusMeta = projectStatusMeta(item.projectStatus);
                  const isLead =
                    projectFilter === "all" &&
                    idx === 0 &&
                    filteredProjects.length >= 3;
                  return (
                    <SpotlightCard
                      key={item.id}
                      delay={idx * 0.06}
                      immediate={hasFilteredProjects}
                      className={isLead ? "md:col-span-2 lg:col-span-2" : ""}
                    >
                      <div className="flex h-full flex-col">
                        <button
                          type="button"
                          data-cursor="view"
                          ref={registerMediaRef("projects", item.id)}
                          onClick={(e) =>
                            openModal(filteredProjects, item, e.currentTarget, "projects")
                          }
                          className={`relative w-full overflow-hidden bg-black text-left transition-opacity duration-200 ${
                            liftedItemId === item.id && modalSourceGroup === "projects"
                              ? "opacity-15"
                              : "opacity-100"
                          } ${
                            isLead
                              ? "aspect-[16/9] md:aspect-[16/8.5]"
                              : aspectRatioClass("16:9")
                          }`}
                        >
                          {item.coverUrl ? (
                            <img
                              src={item.coverUrl}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-zinc-950 text-zinc-600">
                              <Code2 className="h-9 w-9" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                          <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider backdrop-blur-md ${statusMeta.tone}`}
                            >
                              {statusMeta.label}
                            </span>
                            <span className="font-mono text-[10px] text-zinc-300 bg-black/45 px-2 py-0.5 rounded-full backdrop-blur-md">
                              {item.year}
                            </span>
                          </div>
                        </button>

                        <div className="flex flex-1 flex-col justify-between p-5 gap-4">
                          <div>
                            <button
                              type="button"
                              onClick={() => openModal(filteredProjects, item, null, "projects")}
                              className="text-left"
                            >
                              <h3 className="font-display text-xl font-semibold text-[#f4f3ef] transition group-hover:text-[#f5c98a]">
                                {item.title}
                              </h3>
                            </button>
                            {item.subtitle && (
                              <p className="mt-1.5 text-sm text-zinc-400 line-clamp-2">
                                {item.subtitle}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-3 border-t border-white/8 pt-3.5">
                            <div className="flex flex-wrap gap-1.5 min-w-0">
                              {item.tags.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md border border-white/8 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              {item.repoUrl && (
                                <a
                                  href={item.repoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`${item.title} code`}
                                  className="text-zinc-400 transition hover:text-white"
                                >
                                  <Code2 className="h-4 w-4" />
                                </a>
                              )}
                              {item.externalUrl && (
                                <a
                                  href={item.externalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`${item.title} live`}
                                  className="text-[#e8a855] transition hover:text-[#f5c98a]"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </SpotlightCard>
                  );
                })}
              </div>
            </section>
          )}

          {/* 01b / Featured — Horizontal Scroll */}
          {projects.length > 0 && (
            <HorizontalScroll
              items={projects.slice(0, 6)}
              heading="Featured Builds"
              eyebrow="Scroll sideways"
              activeItemId={modalSourceGroup === "featured" ? liftedItemId : null}
              onSelectItem={(item, el) => {
                if (el) mediaRefs.current.set(`featured:${item.id}`, el);
                openModal(projects.slice(0, 6), item, el, "featured");
              }}
            />
          )}

          {/* 02 / Achievements & Certificates — Single Section with Toggle */}
          {(() => {
            const showAchievements =
              profile.sections.achievements && achievements.length > 0;
            const showCertificates =
              profile.sections.certificates && certificates.length > 0;
            if (!showAchievements && !showCertificates) return null;

            const activeRecognitionTab =
              showAchievements && showCertificates
                ? recognitionTab
                : showAchievements
                  ? "achievements"
                  : "certificates";

            return (
              <section id="achievements" className="scroll-mt-28 space-y-6 sm:space-y-9">
                <motion.div
                  variants={fadeInUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.65, ease: EASE }}
                  className="flex flex-col gap-4 sm:gap-5 sm:flex-row sm:items-end sm:justify-between border-b border-white/8 pb-4 sm:pb-5"
                >
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#e8a855]">
                      02 · Milestones &amp; Credentials
                    </p>
                    <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight">
                      {activeRecognitionTab === "achievements"
                        ? "Achievements"
                        : "Certificates"}
                    </h2>
                  </div>

                  {showAchievements && showCertificates && (
                    <div
                      role="tablist"
                      aria-label="Achievements and Certificates"
                      className="inline-flex w-fit max-w-full self-start sm:self-auto items-center gap-1 rounded-full border border-white/10 bg-white/[0.02] p-1"
                    >
                      {(
                        [
                          {
                            id: "achievements",
                            label: "Achievements",
                            count: achievements.length,
                          },
                          {
                            id: "certificates",
                            label: "Certificates",
                            count: certificates.length,
                          },
                        ] as const
                      ).map((tab) => {
                        const active = activeRecognitionTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setRecognitionTab(tab.id)}
                            className={`relative inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 sm:py-1.5 font-mono text-[11px] transition ${
                              active
                                ? "text-[#070709] font-medium"
                                : "text-zinc-400 hover:text-zinc-100"
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="recognition-filter-pill"
                                transition={{
                                  type: "spring",
                                  stiffness: 360,
                                  damping: 32,
                                }}
                                className="absolute inset-0 rounded-full bg-[#e8a855]"
                              />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                            <span
                              className={`relative z-10 text-[10px] ${
                                active ? "text-[#070709]/70" : "text-zinc-500"
                              }`}
                            >
                              {tab.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>

                <AnimatePresence mode="wait" initial={false}>
                  {activeRecognitionTab === "achievements" ? (
                    <motion.div
                      key="tab-achievements"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.28, ease: EASE }}
                      className="divide-y divide-white/8 rounded-2xl border border-white/10 bg-[#0d0d12]/36 backdrop-blur-md overflow-hidden"
                    >
                      {achievements.map((item, idx) => (
                        <motion.button
                          key={item.id}
                          type="button"
                          data-cursor="open"
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            duration: 0.35,
                            delay: idx * 0.04,
                            ease: EASE,
                          }}
                          onClick={() =>
                            openModal(achievements, item, null, "achievements")
                          }
                          className="group w-full text-left flex flex-col sm:flex-row sm:items-center gap-4 px-5 py-5 sm:px-7 sm:py-6 transition hover:bg-white/[0.04]"
                        >
                          <div className="flex items-center gap-4 sm:w-36 shrink-0">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e8a855]/25 bg-[#e8a855]/10 text-[#e8a855] transition group-hover:scale-105 group-hover:border-[#e8a855]/60">
                              {idx === 0 ? (
                                <Trophy className="h-4 w-4" />
                              ) : (
                                <Award className="h-4 w-4" />
                              )}
                            </span>
                            <span className="font-mono text-xs text-zinc-500">
                              {item.dateLabel || item.year}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-display text-lg font-medium text-[#f4f3ef] transition group-hover:text-[#f5c98a]">
                              {item.title}
                            </h3>
                            {item.issuer && (
                              <p className="mt-0.5 text-xs font-mono uppercase tracking-wider text-zinc-500">
                                {item.issuer}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                            {item.metrics && (
                              <span className="rounded-full border border-[#e8a855]/25 bg-[#e8a855]/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[#f5c98a]">
                                {item.metrics}
                              </span>
                            )}
                            <ArrowUpRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#e8a855]" />
                          </div>
                        </motion.button>
                      ))}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="tab-certificates"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.28, ease: EASE }}
                      className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
                    >
                      {certificates.map((item, idx) => (
                        <SpotlightCard key={item.id} delay={idx * 0.05} immediate>
                          <div className="flex h-full flex-col">
                            <button
                              type="button"
                              data-cursor="view"
                              ref={registerMediaRef("certificates", item.id)}
                              onClick={(e) =>
                                openModal(
                                  certificates,
                                  item,
                                  e.currentTarget,
                                  "certificates"
                                )
                              }
                              className={`relative aspect-[16/10] w-full overflow-hidden bg-black text-left transition-opacity duration-200 ${
                                liftedItemId === item.id &&
                                modalSourceGroup === "certificates"
                                  ? "opacity-15"
                                  : "opacity-100"
                              }`}
                            >
                              {item.coverUrl ? (
                                <img
                                  src={item.coverUrl}
                                  alt={item.title}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#121218] to-[#08080c] text-[#e8a855]/70">
                                  <FileText className="h-10 w-10" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8a855]/30 bg-black/55 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#f5c98a] backdrop-blur-md">
                                  <FileText className="h-3 w-3" />
                                  {item.metrics || "Verified"}
                                </span>
                                {(item.dateLabel || item.year) && (
                                  <span className="rounded-full bg-black/50 px-2 py-0.5 font-mono text-[10px] text-zinc-300 backdrop-blur-md">
                                    {item.dateLabel || item.year}
                                  </span>
                                )}
                              </div>
                            </button>

                            <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                              <div>
                                {item.issuer && (
                                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                                    {item.issuer}
                                  </p>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    openModal(
                                      certificates,
                                      item,
                                      null,
                                      "certificates"
                                    )
                                  }
                                  className="mt-1 text-left"
                                >
                                  <h3 className="font-display text-lg font-semibold leading-snug text-[#f4f3ef] transition group-hover:text-[#f5c98a]">
                                    {item.title}
                                  </h3>
                                </button>
                              </div>

                              <div className="flex items-center justify-between border-t border-white/8 pt-3.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openModal(
                                      certificates,
                                      item,
                                      null,
                                      "certificates"
                                    )
                                  }
                                  className="inline-flex w-full items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400 transition hover:text-[#f5c98a]"
                                >
                                  <span>Preview</span>
                                  <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#e8a855]" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </SpotlightCard>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>
            );
          })()}

          {/* 04 / Optional Works (Engineering / Case Studies if enabled) */}
          {profile.sections.works && works.length > 0 && (
            <section id="works" className="scroll-mt-28 space-y-9">
              <motion.div
                variants={fadeInUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.65, ease: EASE }}
                className="border-b border-white/8 pb-5"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#e8a855]">
                  03 · Selected Works
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight">
                  Case{" "}
                  <span className="font-serif italic font-normal text-[#f2c482]">
                    Studies
                  </span>
                </h2>
              </motion.div>

              <div className="grid gap-6 md:grid-cols-2">
                {works.map((item, idx) => (
                  <SpotlightCard key={item.id} delay={idx * 0.06}>
                    <button
                      type="button"
                      data-cursor="view"
                      ref={registerMediaRef("works", item.id)}
                      onClick={(e) => openModal(works, item, e.currentTarget, "works")}
                      className={`w-full text-left transition-opacity duration-200 ${
                        liftedItemId === item.id && modalSourceGroup === "works"
                          ? "opacity-15"
                          : "opacity-100"
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                        {item.coverUrl ? (
                          <img
                            src={item.coverUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-zinc-950 text-zinc-600">
                            <Sparkles className="h-8 w-8" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                        <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                          <h3 className="font-display text-xl font-semibold text-white">
                            {item.title}
                          </h3>
                          <span className="font-mono text-xs text-zinc-300">
                            {item.year}
                          </span>
                        </div>
                      </div>
                    </button>
                  </SpotlightCard>
                ))}
              </div>
            </section>
          )}

          {/* 05 / Side Quests — Video Edits & Visuals */}
          {profile.sections.videos && videos.length > 0 && (
            <section id="side-quests" className="scroll-mt-28 space-y-6 sm:space-y-8">
              <motion.div
                variants={fadeInUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.65, ease: EASE }}
                className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-white/8 pb-4 sm:pb-5"
              >
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-zinc-400">
                    Side Quest · Creative
                  </p>
                  <h2 className="mt-2 font-display text-2xl sm:text-4xl font-semibold tracking-tight text-zinc-100">
                    Edits{" "}
                    <span className="font-serif italic font-normal text-[#f2c482]">
                      &amp; Visuals
                    </span>
                  </h2>
                </div>

                {profile.showreelUrl && (
                  <button
                    type="button"
                    onClick={() => setShowreelOpen(true)}
                    className="inline-flex w-fit items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-zinc-200 transition hover:border-[#e8a855]/45 hover:text-[#f5c98a]"
                  >
                    <Play className="h-3 w-3 fill-current text-[#e8a855]" />
                    Showreel
                  </button>
                )}
              </motion.div>

              <div
                className={
                  videos.length === 2 &&
                  videos.some((v) => v.videoAspect === "9:16") &&
                  videos.some((v) => v.videoAspect !== "9:16")
                    ? "grid gap-5 md:grid-cols-[minmax(0,2.25fr)_minmax(240px,1fr)] md:h-[420px]"
                    : "grid gap-5 md:grid-cols-2 lg:grid-cols-3 items-stretch"
                }
              >
                {videos.map((item, idx) => (
                  <SideQuestCard
                    key={item.id}
                    item={item}
                    delay={idx * 0.06}
                    lifted={liftedItemId === item.id && modalSourceGroup === "videos"}
                    registerMediaRef={registerMediaRef("videos", item.id)}
                    onSelect={(selected, el) =>
                      openModal(videos, selected, el, "videos")
                    }
                  />
                ))}
              </div>
            </section>
          )}

          {/* 06 / About & Stack (Open Editorial Layout) */}
          {profile.sections.about && (() => {
            const { lead, rest } = splitBioLead(profile.bio || "");
            const coreSkills = profile.skills.filter(
              (s) => !CREATIVE_SKILL_RE.test(s)
            );
            const sideSkills = profile.skills.filter((s) =>
              CREATIVE_SKILL_RE.test(s)
            );
            const thirdLabel = profile.location ? "Based" : "Status";
            const thirdValue =
              profile.location ||
              (profile.availabilityEnabled && profile.availabilityText
                ? profile.availabilityText
                : "Available");

            return (
              <section id="about" className="scroll-mt-28 space-y-7 sm:space-y-10">
                <motion.div
                  variants={fadeInUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.65, ease: EASE }}
                  className="border-b border-white/8 pb-4 sm:pb-5"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#e8a855]">
                    About
                  </p>
                  <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight">
                    Behind{" "}
                    <span className="font-serif italic font-normal text-[#f2c482]">
                      the code.
                    </span>
                  </h2>
                </motion.div>

                <div className="grid gap-12 lg:grid-cols-[1.1fr_0.95fr] lg:gap-16 items-start">
                  {/* Left: Editorial statement + crisp hairline facts */}
                  <motion.div
                    variants={fadeInUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: "some" }}
                    transition={{ duration: 0.7, ease: EASE }}
                    className="space-y-7"
                  >
                    {lead && (
                      <p className="font-display text-2xl sm:text-[1.85rem] font-medium leading-[1.35] tracking-[-0.02em] text-[#f4f3ef]">
                        {lead}
                      </p>
                    )}
                    {rest && (
                      <p className="max-w-lg text-sm sm:text-base leading-relaxed text-zinc-400 whitespace-pre-line">
                        {rest}
                      </p>
                    )}

                    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-6 border-t border-white/10 pt-6">
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                          Focus
                        </dt>
                        <dd className="mt-1.5 text-sm font-medium text-zinc-100">
                          Web &amp; Prototypes
                        </dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                          Side Quest
                        </dt>
                        <dd className="mt-1.5 text-sm font-medium text-zinc-100">
                          Film &amp; Edits
                        </dd>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                          {thirdLabel}
                        </dt>
                        <dd className="mt-1.5 text-sm font-medium text-[#f5c98a]">
                          {thirdValue}
                        </dd>
                      </div>
                    </dl>
                  </motion.div>

                  {/* Right: Minimal architectural Stack panel */}
                  {profile.skills.length > 0 && (
                    <SpotlightCard delay={0.08} className="p-6 sm:p-8">
                      <div className="space-y-7">
                        {coreSkills.length > 0 && (
                          <div className="space-y-4">
                            <div className="flex items-center justify-between border-b border-white/8 pb-3">
                              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-400">
                                Core Stack
                              </span>
                              <span className="font-mono text-[10px] text-[#e8a855]">
                                {String(coreSkills.length).padStart(2, "0")}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {coreSkills.map((skill, idx) => (
                                <motion.span
                                  key={skill}
                                  initial={{ opacity: 0, y: 8 }}
                                  whileInView={{ opacity: 1, y: 0 }}
                                  viewport={{ once: true, amount: "some" }}
                                  transition={{
                                    duration: 0.35,
                                    delay: idx * 0.035,
                                    ease: EASE,
                                  }}
                                  whileHover={{ y: -2 }}
                                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-[#e8a855]/45 hover:bg-[#e8a855]/[0.07] hover:text-white"
                                >
                                  <span className="h-1 w-1 rounded-full bg-[#e8a855]/80" />
                                  {skill}
                                </motion.span>
                              ))}
                            </div>
                          </div>
                        )}

                        {sideSkills.length > 0 && (
                          <div className="space-y-3 border-t border-white/8 pt-5">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-500">
                                Creative Tools
                              </span>
                              <span className="font-mono text-[10px] text-zinc-600">
                                Side Quest
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {sideSkills.map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded-full border border-white/8 bg-transparent px-3 py-1.5 font-mono text-[11px] text-zinc-400 transition hover:border-white/25 hover:text-zinc-200"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </SpotlightCard>
                  )}
                </div>
              </section>
            );
          })()}

          {/* 07 / Minimal Contact */}
          {profile.sections.contact && (
            <motion.section
              id="contact"
              variants={fadeInUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.7, ease: EASE }}
              className="scroll-mt-24 rounded-3xl border border-white/10 hero-glow p-7 sm:p-14 md:p-16 text-center backdrop-blur-sm"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#e8a855]">
                Contact
              </p>
              <h2 className="mx-auto mt-3 sm:mt-4 max-w-xl font-display text-[2rem] leading-[1.08] sm:text-5xl font-semibold tracking-tight">
                Let&apos;s build something{" "}
                <span className="font-serif italic font-normal text-[#f2c482]">
                  remarkable.
                </span>
              </h2>

              {profile.email && (
                <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
                  <a
                    href={`mailto:${profile.email}`}
                    data-cursor="grow"
                    className="btn-sheen inline-flex items-center justify-center gap-2 rounded-full bg-[#e8a855] px-5 sm:px-6 py-3 text-xs sm:text-sm font-semibold text-[#070709] transition hover:bg-[#f5c98a] break-all"
                  >
                    <Mail className="h-4 w-4 shrink-0" />
                    {profile.email}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-black/35 px-5 py-3 text-xs sm:text-sm font-medium text-zinc-200 transition hover:border-white/30"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              )}

              {profile.socials.length > 0 && (
                <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
                  {profile.socials.map((soc) => (
                    <a
                      key={soc.id}
                      href={soc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400 transition hover:text-[#e8a855]"
                    >
                      {soc.label}
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              )}
            </motion.section>
          )}
        </main>

        {/* Minimal Footer — extra bottom clearance on mobile for floating dock */}
        <footer className="relative z-10 border-t border-white/8 bg-[#050507]/38 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-col items-center sm:items-start gap-2 px-5 pt-6 pb-28 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:py-7">
            <p className="font-display text-xs font-semibold tracking-[0.18em] text-zinc-300">
              {profile.brandName}
              <span className="ml-2 font-mono text-[10px] font-normal tracking-normal text-zinc-600">
                © {new Date().getFullYear()} {profile.displayName}
              </span>
            </p>
            {profile.footerNote && (
              <p className="text-[11px] text-zinc-600">{profile.footerNote}</p>
            )}
          </div>
        </footer>

        {/* Magic Move Shared-Element Item Modal */}
        <ItemModal
          item={activeModalItem}
          origin={modalOrigin}
          getOriginForItem={getOriginForItem}
          onActiveCardChange={(active) =>
            setLiftedItemId(active && activeModalItem ? activeModalItem.id : null)
          }
          onClose={() => {
            setLiftedItemId(null);
            setModalOrigin(null);
            setModalIndex(-1);
            setModalList([]);
          }}
          hasPrev={modalIndex > 0}
          hasNext={modalIndex >= 0 && modalIndex < modalList.length - 1}
          onPrev={() => setModalIndex((i) => Math.max(0, i - 1))}
          onNext={() =>
            setModalIndex((i) => Math.min(modalList.length - 1, i + 1))
          }
        />

        {/* Animated Showreel Modal */}
        <AnimatePresence>
          {showreelOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
              role="dialog"
              aria-modal="true"
              aria-label="Showreel player"
              onClick={() => setShowreelOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 10 }}
                transition={{ duration: 0.28, ease: EASE }}
                className="relative w-full max-w-5xl rounded-2xl border border-white/12 bg-[#0b0b0f] p-4 sm:p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {profile.showreelTitle || "Side Quest Reel"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowreelOpen(false)}
                    aria-label="Close showreel"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/5 text-zinc-200 transition hover:border-[#e8a855]/45 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <MediaPlayer
                  videoUrl={profile.showreelUrl}
                  posterUrl={showreelPoster}
                  title={profile.showreelTitle || "Reel"}
                  aspect="16:9"
                  autoPlay={Boolean(profile.showreelUrl)}
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
