"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "@/components/animations";
import {
  Code,
  Cpu,
  Database,
  Layers,
  Palette,
  Rocket,
  Server,
  Smartphone,
  Trophy,
  Wand2,
} from "lucide-react";

const ICON_MAP: Record<string, React.ElementType> = {
  react: Code,
  nextjs: Code,
  next: Code,
  javascript: Code,
  typescript: Code,
  python: Code,
  node: Server,
  nodejs: Server,
  tailwind: Palette,
  css: Palette,
  html: Code,
  sql: Database,
  postgresql: Database,
  mysql: Database,
  mongodb: Database,
  aws: Server,
  docker: Layers,
  kubernetes: Layers,
  figma: Palette,
  ui: Palette,
  design: Palette,
  three: Code,
  blender: Code,
  mobile: Smartphone,
  reactnative: Smartphone,
  ios: Smartphone,
  android: Smartphone,
  hackathon: Trophy,
  award: Trophy,
  competition: Trophy,
  rocket: Rocket,
  magic: Wand2,
  ai: Cpu,
  ml: Cpu,
};

function getIcon(skill: string) {
  const key = skill.toLowerCase();
  const Icon = ICON_MAP[key] || Code;
  return <Icon className="h-5 w-5" />;
}

interface ExpandableCardProps {
  title: string;
  label?: string;
  description?: string;
  tags?: string[];
  accent?: string;
}

export function ExpandableCard({
  title,
  label = "Skill",
  description,
  tags = [],
  accent = "#e8a855",
}: ExpandableCardProps) {
  const [active, setActive] = useState(false);
  const desc =
    description ||
    `Focused on crafting performant, accessible experiences with ${title}.`;

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      className="group relative flex flex-col rounded-2xl border border-white/8 bg-white/[0.02] p-6 transition-all duration-300 hover:border-[#e8a855]/40 hover:bg-white/[0.05]"
      onClick={() => setActive((a) => !a)}
      style={{ borderColor: active ? accent : "rgba(255,255,255,0.08)" }}
    >
      <div className="flex items-center gap-3 mb-4">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] transition-colors group-hover:border-[#e8a855]/60"
          style={{ color: accent }}
        >
          {getIcon(title)}
        </div>
        <div>
          <h3 className="font-display text-sm font-semibold text-[#f4f3ef] tracking-tight">
            {title}
          </h3>
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            {label}
          </p>
        </div>
      </div>

      <p className="text-sm text-zinc-400 leading-relaxed mb-4 line-clamp-3 group-hover:max-h-none group-hover:line-clamp-none transition-all duration-300">
        {desc}
      </p>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-auto">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-white/8 bg-white/[0.03] px-2.5 py-0.5 font-mono text-[10px] text-zinc-400 transition-colors group-hover:border-[#e8a855]/50 group-hover:text-[#f5c98a]"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        {active && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="mt-5 pt-5 border-t border-white/8"
            layout
          >
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#e8a855]">
              <span className="h-1 w-1 rounded-full bg-[#e8a855]" />
              Expanded — click to collapse
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        aria-expanded={active}
        className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-opacity flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.08] text-zinc-300 hover:bg-[#e8a855] hover:text-[#070709]"
        onClick={(e) => {
          e.stopPropagation();
          setActive((a) => !a);
        }}
      >
        {active ? (
          <span className="text-[10px] font-bold">✕</span>
        ) : (
          <span className="text-[10px] font-bold">+</span>
        )}
      </button>
    </motion.div>
  );
}
