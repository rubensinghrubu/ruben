"use client";

import { useEffect, useRef } from "react";

interface SonarPulse {
  x: number;
  y: number;
  startTime: number;
}

export function AnimatedBackdrop() {
  const lightPoolRef = useRef<HTMLDivElement | null>(null);
  const pulseCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    const target = { x: -400, y: -400, active: 0 };
    const smooth = { x: -400, y: -400, active: 0 };
    const pulses: SonarPulse[] = [];

    const canvas = pulseCanvasRef.current;
    const ctx = canvas?.getContext("2d") || null;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const applyGlow = (x: number, y: number, active: number) => {
      const pool = lightPoolRef.current;
      if (!pool) return;
      pool.style.opacity = String(active);
      pool.style.background = `radial-gradient(420px circle at ${x}px ${y}px, rgba(232,168,85,0.14) 0%, rgba(232,168,85,0.045) 42%, transparent 74%)`;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (target.active === 0) {
        smooth.x = e.clientX;
        smooth.y = e.clientY;
      }
      target.x = e.clientX;
      target.y = e.clientY;
      target.active = 1;
    };

    const onPointerLeave = () => {
      target.active = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotion) return;
      pulses.push({
        x: e.clientX,
        y: e.clientY,
        startTime: performance.now(),
      });
    };

    const loop = (now: number) => {
      const ease = reducedMotion ? 1 : 0.14;
      smooth.x += (target.x - smooth.x) * ease;
      smooth.y += (target.y - smooth.y) * ease;
      smooth.active += (target.active - smooth.active) * 0.085;

      applyGlow(smooth.x, smooth.y, smooth.active);

      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        for (let i = pulses.length - 1; i >= 0; i--) {
          const p = pulses[i];
          const age = (now - p.startTime) / 920;
          if (age >= 1) {
            pulses.splice(i, 1);
            continue;
          }
          const eased = 1 - Math.pow(1 - age, 3);
          const radius = 16 + eased * 420;
          const alpha = (1 - age) * 0.36;

          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(232, 168, 85, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();

          const waveGlow = ctx.createRadialGradient(
            p.x,
            p.y,
            Math.max(0, radius - 56),
            p.x,
            p.y,
            radius
          );
          waveGlow.addColorStop(0, "rgba(232, 168, 85, 0)");
          waveGlow.addColorStop(
            0.85,
            `rgba(232, 168, 85, ${(alpha * 0.16).toFixed(3)})`
          );
          waveGlow.addColorStop(1, "rgba(232, 168, 85, 0)");
          ctx.fillStyle = waveGlow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    resize();
    applyGlow(-400, -400, 0);
    rafId = window.requestAnimationFrame(loop);

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave
      );
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050507]"
    >
      {/* Pure cursor-tracking warm tungsten glow pool */}
      <div ref={lightPoolRef} className="absolute inset-0 opacity-0" />

      {/* Subtle click sonar pulse ring */}
      <canvas ref={pulseCanvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
