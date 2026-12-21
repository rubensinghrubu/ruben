"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { EASE } from "@/components/animations";

interface TextRevealProps {
  children: string | React.ReactNode;
  mode?: "chars" | "words" | "lines";
  delay?: number;
  stagger?: number;
  duration?: number;
  yOffset?: number;
  className?: string;
}

/* Splits a string into wrapped spans for char/word/line animation */
function splitText(text: string, mode: "chars" | "words" | "lines") {
  if (mode === "lines") {
    return text.split("\n").map((line, i) => (
      <span key={i} className="reveal-line" style={{ display: "block" }}>
        {line.length > 0 ? splitText(line, "chars") : " "}
      </span>
    ));
  }
  if (mode === "words") {
    return text.split(" ").map((word, i) => (
      <span key={i} className="reveal-word">
        {splitText(word, "chars")}
        {i < text.split(" ").length - 1 && <span className="reveal-space"> </span>}
      </span>
    ));
  }
  return text.split("").map((char, i) => (
    <span key={i} className="reveal-char">
      {char === " " ? "\u00A0" : char}
    </span>
  ));
}

export function TextReveal({
  children,
  mode = "chars",
  delay = 0,
  stagger = 0.02,
  duration = 0.7,
  yOffset = 60,
  className = "",
}: TextRevealProps) {
  const text = typeof children === "string" ? children : "";
  const [mounted, setMounted] = useState(false);
  const [parts, setParts] = useState<React.ReactNode[]>([]);

  useEffect(() => {
    setMounted(true);
    if (!text) return;
    setParts(splitText(text, mode));
  }, [text, mode]);

  useEffect(() => {
    if (mounted && !parts.length && text) {
      setParts(splitText(text, mode));
    }
  }, [mounted, text, mode, parts.length]);

  return (
    <span
      className={`reveal-wrap inline-block ${className}`}
      style={{ transition: "opacity 0.3s ease" }}
    >
      {mounted && parts.length ? (
        parts.map((part, i) => (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: yOffset, filter: `blur(${yOffset / 10}px)` }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              delay: delay + i * stagger,
              duration,
              ease: EASE,
            }}
            className="reveal-item"
          >
            {part}
          </motion.span>
        ))
      ) : (
        typeof children === "string" ? children : children
      )}
    </span>
  );
}
