"use client";

import { useCallback, useState, type ReactNode } from "react";
import { motion } from "framer-motion";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
  onClick?: () => void;
}

export function SpotlightCard({
  children,
  className = "",
  delay = 0,
  immediate = false,
  onClick,
}: SpotlightCardProps) {
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setSpot({ x, y, active: true });

      // Gentle 3D tilt based on pointer position within the card
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rx = ((y - centerY) / centerY) * -4; // rotate X
      const ry = ((x - centerX) / centerX) * 4; // rotate Y
      setTilt({ rx, ry });
    },
    []
  );

  const handleMouseLeave = useCallback(() => {
    setSpot((prev) => ({ ...prev, active: false }));
    setTilt({ rx: 0, ry: 0 });
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      {...(immediate
        ? { animate: { opacity: 1, y: 0 } }
        : {
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: "some" },
          })}
      transition={{
        duration: immediate ? 0.35 : 0.65,
        delay: immediate ? Math.min(delay, 0.12) : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{
        // Subtle 3D tilt on hover
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(1, 1, 1)`,
        transformOrigin: "center center",
        transition: "transform 0.15s cubic-bezier(0.23, 1, 0.32, 1) 0s",
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl glass-card transition-colors duration-300 ${className}`}
    >
      {/* Pointer-tracking ambient spotlight sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-500"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${spot.x}px ${spot.y}px, rgba(232, 168, 85, 0.11), transparent 48%)`,
        }}
      />
      <div className="relative z-20 h-full">{children}</div>
    </motion.div>
  );
}
