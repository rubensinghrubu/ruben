"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TextReveal } from "./TextReveal";
import type { SiteProfile } from "@/lib/types";

interface LoadingScreenProps {
  profile: SiteProfile;
}

export function LoadingScreen({ profile }: LoadingScreenProps) {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const ms = Math.max(500, Math.min(10000, profile.loadingScreenDuration * 1000));
    const t = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(t);
  }, [profile.loadingScreenDuration]);

  const showImage = Boolean(profile.loadingScreenImageUrl && profile.loadingScreenEnabled);
  const text = profile.loadingScreenText || profile.displayName || "Ruben";
  const initial = text.trim().charAt(0).toUpperCase();

  if (!profile.loadingScreenEnabled) {
    return null;
  }

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          className="fixed inset-0 z-[60] bg-[#070709] flex items-center justify-center"
        >
          <div className="flex flex-col items-center justify-center gap-6 text-[#f4f3ef]">
            {/* Logo: uploaded image or initial letter */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="relative h-20 w-20 rounded-full border-2 border-[#e8a855]/40 flex items-center justify-center"
            >
              {showImage ? (
                <img
                  src={profile.loadingScreenImageUrl}
                  alt={text}
                  referrerPolicy="no-referrer"
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <motion.span
                  initial={{ rotate: -12 }}
                  animate={{ rotate: 0 }}
                  transition={{ duration: 1, delay: 0.4, ease: "easeOut" }}
                  className="font-mono text-2xl font-bold tracking-widest text-[#e8a855]"
                >
                  {initial}
                </motion.span>
              )}
              <div className="absolute inset-1 rounded-full border border-white/10" />
            </motion.div>

            <TextReveal
              mode="chars"
              delay={0.5}
              stagger={0.035}
              duration={0.8}
              yOffset={40}
              className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#f4f3ef]"
            >
              {text}
            </TextReveal>

            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="h-[2px] w-24 rounded-full bg-[#e8a855]/40"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
