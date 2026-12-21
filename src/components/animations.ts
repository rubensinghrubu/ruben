"use client";

import { type Variants } from "framer-motion";

export const EASE = [0.23, 1, 0.32, 1] as const;
export const EASE_OUT = [0.25, 1, 0.5, 1] as const;
export const EASE_IN_OUT = [0.4, 0, 0.2, 1] as const;

/* ------------------------------------------------------------------ */
/* Section / list reveal variants                                     */
/* ------------------------------------------------------------------ */

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: { opacity: 1, scale: 1 },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
};

export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ease: EASE, duration: 0.55 },
  },
};

/* ------------------------------------------------------------------ */
/* Page transitions                                                   */
/* ------------------------------------------------------------------ */

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

export const pageTransition = {
  type: "tween",
  ease: EASE_OUT,
  duration: 0.3,
};

/* ------------------------------------------------------------------ */
/* Hover / interactive micro-motion                                   */
/* ------------------------------------------------------------------ */

export const hoverLift: Variants = {
  rest: { y: 0 },
  hover: { y: -6 },
  tap: { y: 0, scale: 0.98 },
};

export const hoverScale: Variants = {
  rest: { scale: 1 },
  hover: { scale: 1.02 },
  tap: { scale: 0.96 },
};

export const pulseGlow: Variants = {
  rest: { opacity: 0.6, scale: 1 },
  hover: { opacity: 1, scale: 1.05 },
};

/* ------------------------------------------------------------------ */
/* Modal / overlay                                                    */
/* ------------------------------------------------------------------ */

export const modalOverlay: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

export const modalContent: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 20 },
  visible: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, y: 12 },
};

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

export const transitionSpring = {
  type: "spring",
  stiffness: 340,
  damping: 34,
  restDelta: 0.001,
};

export const transitionSmooth = {
  type: "tween",
  ease: EASE,
  duration: 0.5,
};
