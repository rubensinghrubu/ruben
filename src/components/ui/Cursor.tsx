"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from "framer-motion";

type CursorMode = "default" | "pointer" | "label" | "hidden" | "text";

const LABEL_MAP: Record<string, string> = {
  view: "VIEW",
  play: "PLAY",
  open: "OPEN",
  drag: "DRAG",
  explore: "VIEW",
};

export function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<CursorMode>("default");
  const [label, setLabel] = useState("");
  const [pressed, setPressed] = useState(false);

  const visibleRef = useRef(false);
  const lastPosRef = useRef({ x: -120, y: -120 });
  const modeRef = useRef<CursorMode>("default");
  const labelRef = useRef("");

  // Instant precision dot position (zero React re-renders)
  const rawX = useMotionValue(-120);
  const rawY = useMotionValue(-120);

  // Silky spring-delayed trailing ring
  const ringX = useSpring(rawX, { stiffness: 320, damping: 28, mass: 0.45 });
  const ringY = useSpring(rawY, { stiffness: 320, damping: 28, mass: 0.45 });

  // Soft ambient halo gliding slightly slower behind
  const haloX = useSpring(rawX, { stiffness: 110, damping: 24, mass: 0.8 });
  const haloY = useSpring(rawY, { stiffness: 110, damping: 24, mass: 0.8 });

  useEffect(() => {
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!finePointer || reduced) {
      return;
    }

    setEnabled(true);
    document.body.classList.add("custom-cursor-on");

    const applyMode = (nextMode: CursorMode, nextLabel: string) => {
      if (modeRef.current !== nextMode) {
        modeRef.current = nextMode;
        setMode(nextMode);
      }
      if (labelRef.current !== nextLabel) {
        labelRef.current = nextLabel;
        setLabel(nextLabel);
      }
    };

    const updateModeFromTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        applyMode("default", "");
        return;
      }

      if (target.closest("input, textarea, select, [contenteditable='true']")) {
        applyMode("text", "");
        return;
      }

      const labeledEl = target.closest<HTMLElement>("[data-cursor]");
      if (labeledEl) {
        const key = (labeledEl.dataset.cursor || "").toLowerCase();
        if (key && LABEL_MAP[key]) {
          applyMode("label", LABEL_MAP[key]);
          return;
        }
      }

      if (target.closest("a, button, [role='button'], label[for]")) {
        applyMode("pointer", "");
        return;
      }

      applyMode("default", "");
    };

    let scrollRafId = 0;
    const recheckAtLastPointer = () => {
      if (!visibleRef.current) return;
      if (scrollRafId) return;
      scrollRafId = window.requestAnimationFrame(() => {
        scrollRafId = 0;
        if (!visibleRef.current) return;
        const { x, y } = lastPosRef.current;
        if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) {
          return;
        }
        const hit = document.elementFromPoint(x, y);
        updateModeFromTarget(hit);
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      lastPosRef.current = { x: e.clientX, y: e.clientY };
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      visibleRef.current = true;
      updateModeFromTarget(e.target);
    };

    const onPointerDown = () => setPressed(true);
    const onPointerUp = () => setPressed(false);

    const onPointerLeave = () => {
      visibleRef.current = false;
      applyMode("hidden", "");
      setPressed(false);
    };

    const onPointerEnter = (e: PointerEvent) => {
      lastPosRef.current = { x: e.clientX, y: e.clientY };
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      visibleRef.current = true;
      updateModeFromTarget(e.target);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("scroll", recheckAtLastPointer, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", recheckAtLastPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    document.documentElement.addEventListener("pointerenter", onPointerEnter);

    return () => {
      if (scrollRafId) window.cancelAnimationFrame(scrollRafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("scroll", recheckAtLastPointer, {
        capture: true,
      });
      window.removeEventListener("resize", recheckAtLastPointer);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave
      );
      document.documentElement.removeEventListener(
        "pointerenter",
        onPointerEnter
      );
      document.body.classList.remove("custom-cursor-on");
    };
  }, [rawX, rawY]);

  if (!enabled) return null;

  const isHidden = mode === "hidden" || mode === "text";
  const isLabel = mode === "label";
  const isPointer = mode === "pointer";

  const ringWidth = isLabel ? 68 : isPointer ? 52 : 34;
  const ringHeight = isLabel ? 30 : isPointer ? 52 : 34;
  const ringScale = pressed ? (isLabel ? 0.92 : 0.78) : 1;

  return (
    <>
      {/* Subtle ambient tungsten spotlight trailing under cursor */}
      <motion.div
        aria-hidden="true"
        style={{
          x: haloX,
          y: haloY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{ opacity: isHidden ? 0 : isLabel ? 0.9 : 0.65 }}
        transition={{ duration: 0.3 }}
        className="pointer-events-none fixed top-0 left-0 z-[5] h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(232,168,85,0.085)_0%,rgba(232,168,85,0.02)_42%,transparent_70%)]"
      />

      {/* Spring-delayed outer hairline ring / frosted micro-pill */}
      <motion.div
        aria-hidden="true"
        style={{
          x: ringX,
          y: ringY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          width: ringWidth,
          height: ringHeight,
          scale: ringScale,
          opacity: isHidden ? 0 : 1,
          borderRadius: 999,
          borderColor: isLabel
            ? "rgba(232, 168, 85, 0.85)"
            : isPointer
              ? "rgba(232, 168, 85, 0.72)"
              : "rgba(244, 243, 239, 0.34)",
          backgroundColor: isLabel
            ? "rgba(14, 12, 10, 0.74)"
            : isPointer
              ? "rgba(232, 168, 85, 0.1)"
              : "rgba(255, 255, 255, 0)",
        }}
        transition={{
          type: "spring",
          stiffness: 420,
          damping: 32,
          mass: 0.5,
          opacity: { duration: 0.18 },
        }}
        className={`pointer-events-none fixed top-0 left-0 z-[9998] flex items-center justify-center border ${
          isLabel ? "backdrop-blur-md" : ""
        }`}
      >
        <AnimatePresence mode="wait">
          {isLabel && label && (
            <motion.span
              key={label}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.15 }}
              className="font-mono text-[9px] font-medium tracking-[0.22em] text-[#f5c98a]"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Instant precision center dot */}
      <motion.div
        aria-hidden="true"
        style={{
          x: rawX,
          y: rawY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          scale: isHidden || isLabel ? 0 : pressed ? 1.6 : isPointer ? 0.75 : 1,
          opacity: isHidden || isLabel ? 0 : 1,
        }}
        transition={{ duration: 0.14 }}
        className="pointer-events-none fixed top-0 left-0 z-[9999] h-[5px] w-[5px] rounded-full bg-[#f4f3ef] mix-blend-difference"
      />
    </>
  );
}
