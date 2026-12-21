"use client";

import { useEffect, useRef } from "react";

interface RibbonSpec {
  baseY: number; // 0..1 normalized vertical position
  amp: number; // primary wave amplitude
  amp2: number; // secondary harmonic amplitude
  freq: number; // horizontal frequency
  freq2: number;
  speed: number; // time speed
  phase: number;
  slope: number; // gentle diagonal tilt across screen
  amber: boolean;
  alpha: number;
  lineWidth: number;
  filled: boolean;
}

export function AnimatedBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let t = 0;

    // Smooth internal pointer & scroll refs (zero React re-renders!)
    const targetPointer = { x: 0.5, y: 0.45, active: 0 };
    const smoothPointer = { x: 0.5, y: 0.45, active: 0 };
    let smoothScroll = window.scrollY;

    // Curated architectural topographic silk ribbon field
    const ribbons: RibbonSpec[] = Array.from({ length: 18 }, (_, i) => {
      const ratio = i / 17;
      const amber = i === 3 || i === 7 || i === 11 || i === 15;
      return {
        baseY: 0.08 + ratio * 0.88,
        amp: 28 + (i % 4) * 14,
        amp2: 12 + (i % 3) * 9,
        freq: 0.0014 + (i % 5) * 0.00028,
        freq2: 0.0031 + (i % 4) * 0.00045,
        speed: (0.00042 + (i % 5) * 0.00009) * (i % 2 === 0 ? 1 : -0.78),
        phase: i * 0.62,
        slope: (i % 2 === 0 ? -1 : 1) * (0.025 + (i % 3) * 0.015),
        amber,
        alpha: amber ? 0.42 : 0.18 + (i % 3) * 0.036,
        lineWidth: amber ? 1.4 : 1.0,
        filled: i % 4 === 0,
      };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      targetPointer.x = e.clientX / Math.max(width, 1);
      targetPointer.y = e.clientY / Math.max(height, 1);
      targetPointer.active = 1;
    };

    const onPointerLeave = () => {
      targetPointer.active = 0;
    };

    const drawFrame = () => {
      // Smooth interpolation
      smoothPointer.x += (targetPointer.x - smoothPointer.x) * 0.055;
      smoothPointer.y += (targetPointer.y - smoothPointer.y) * 0.055;
      smoothPointer.active +=
        (targetPointer.active - smoothPointer.active) * 0.04;
      smoothScroll += (window.scrollY - smoothScroll) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const px = smoothPointer.x * width;
      const py = smoothPointer.y * height;
      const step = Math.max(18, Math.floor(width / 72));
      const scrollShift = smoothScroll * 0.04;

      for (let idx = 0; idx < ribbons.length; idx++) {
        const r = ribbons[idx];
        const centerY =
          r.baseY * height +
          Math.sin(t * 0.00025 + r.phase) * 18 -
          (scrollShift * (0.4 + (idx % 4) * 0.16)) % (height * 0.4);

        const points: Array<{ x: number; y: number }> = [];

        for (let x = -step; x <= width + step; x += step) {
          const normX = x / Math.max(width, 1) - 0.5;
          const wave1 = Math.sin(x * r.freq + t * r.speed * 16 + r.phase) * r.amp;
          const wave2 =
            Math.cos(x * r.freq2 - t * r.speed * 11 + r.phase * 1.4) * r.amp2;
          const tilt = normX * height * r.slope;

          let y = centerY + wave1 + wave2 + tilt;

          // Subtle silk deflection & ripple toward cursor
          if (smoothPointer.active > 0.01) {
            const dx = x - px;
            const dy = y - py;
            const dist = Math.hypot(dx, dy);
            const radius = 290;
            if (dist < radius) {
              const influence = Math.pow(1 - dist / radius, 2);
              const direction = dy >= 0 ? 1 : -1;
              y +=
                direction * influence * 34 * smoothPointer.active +
                Math.sin(dist * 0.035 - t * 0.008) *
                  influence *
                  8 *
                  smoothPointer.active;
            }
          }

          points.push({ x, y });
        }

        // Build smooth quadratic path
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length - 1; i++) {
          const xc = (points[i].x + points[i + 1].x) * 0.5;
          const yc = (points[i].y + points[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
        }
        const last = points[points.length - 1];
        ctx.lineTo(last.x, last.y);

        // Optional atmospheric translucent depth band under select ribbons
        if (r.filled) {
          ctx.save();
          ctx.lineTo(width + step, height + 40);
          ctx.lineTo(-step, height + 40);
          ctx.closePath();
          const fillGrad = ctx.createLinearGradient(0, centerY - 60, 0, centerY + 260);
          fillGrad.addColorStop(
            0,
            r.amber ? "rgba(232, 168, 85, 0.048)" : "rgba(110, 128, 160, 0.032)"
          );
          fillGrad.addColorStop(1, "rgba(6, 6, 8, 0)");
          ctx.fillStyle = fillGrad;
          ctx.fill();
          ctx.restore();
        }

        // Stroke filament with feathered horizontal fade & tungsten sheen near cursor
        const strokeGrad = ctx.createLinearGradient(0, 0, width, 0);
        const focusStop = Math.min(0.92, Math.max(0.08, smoothPointer.x));
        if (r.amber) {
          strokeGrad.addColorStop(0, "rgba(232, 168, 85, 0)");
          strokeGrad.addColorStop(0.22, `rgba(232, 168, 85, ${r.alpha * 0.5})`);
          strokeGrad.addColorStop(
            focusStop,
            `rgba(245, 201, 138, ${Math.min(0.46, r.alpha + 0.14 * smoothPointer.active)})`
          );
          strokeGrad.addColorStop(0.8, `rgba(232, 168, 85, ${r.alpha * 0.5})`);
          strokeGrad.addColorStop(1, "rgba(232, 168, 85, 0)");
        } else {
          strokeGrad.addColorStop(0, "rgba(210, 218, 232, 0)");
          strokeGrad.addColorStop(0.25, `rgba(195, 205, 224, ${r.alpha})`);
          strokeGrad.addColorStop(
            focusStop,
            `rgba(232, 198, 152, ${r.alpha + 0.09 * smoothPointer.active})`
          );
          strokeGrad.addColorStop(0.78, `rgba(195, 205, 224, ${r.alpha})`);
          strokeGrad.addColorStop(1, "rgba(210, 218, 232, 0)");
        }

        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = r.lineWidth;
        ctx.stroke();
      }

      if (!reducedMotion) {
        t += 1;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    drawFrame();

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave
      );
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060608]"
    >
      {/* Volumetric diagonal studio beam (top-right) */}
      <div className="animate-beam-a absolute -top-[28%] right-[-8%] h-[115vh] w-[58vw] max-w-[820px] rotate-[-22deg] bg-[radial-gradient(ellipse_at_top,rgba(232,168,85,0.24)_0%,rgba(232,168,85,0.06)_44%,transparent_72%)] blur-3xl" />

      {/* Cool slate architectural counterweight wash (bottom-left) */}
      <div className="animate-beam-b absolute -bottom-[26%] left-[-12%] h-[95vh] w-[62vw] max-w-[860px] rotate-[16deg] bg-[radial-gradient(ellipse_at_bottom,rgba(84,112,164,0.26)_0%,rgba(44,58,86,0.06)_46%,transparent_74%)] blur-3xl" />

      {/* Whisper-faint radial precision dot matrix */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(244,243,239,0.22) 1px, transparent 1px)",
          backgroundSize: "34px 34px",
          maskImage:
            "radial-gradient(ellipse 82% 72% at 50% 44%, rgba(0,0,0,0.4) 0%, #000 58%, transparent 96%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 82% 72% at 50% 44%, rgba(0,0,0,0.4) 0%, #000 58%, transparent 96%)",
        }}
      />

      {/* Fluid topographic silk light ribbon canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle top-down obsidian depth vignette (lightened so ribbons stay airy) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_46%,rgba(4,4,6,0.34)_100%)]" />
    </div>
  );
}
