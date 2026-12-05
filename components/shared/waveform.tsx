"use client";

import { useEffect, useRef, type RefObject } from "react";
import { cn } from "@/lib/utilities";
import { useCalmMotion } from "./providers";

type WaveformProps = {
  variant?: "lines" | "bars";
  /** 0..1 base intensity */
  intensity?: number;
  active?: boolean;
  /** Optional external energy (e.g. speech boundary pulses), decays inside. */
  energyRef?: RefObject<number>;
  className?: string;
  label?: string;
  seed?: number;
};

const GOLD = [201, 160, 99];

/**
 * Canvas waveform. "lines" = layered sine strands for cinematic sections;
 * "bars" = recording/playback visualiser. It is decorative: it does not
 * analyse real audio (speech synthesis output can't be captured in browsers).
 */
export const Waveform = ({
  variant = "lines",
  intensity = 0.6,
  active = true,
  energyRef,
  className,
  label = "Animated sound wave",
  seed = 1,
}: WaveformProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const calm = useCalmMotion();
  const stateRef = useRef({ intensity, active });

  useEffect(() => {
    stateRef.current = { intensity, active };
  }, [intensity, active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let amp = stateRef.current.active ? stateRef.current.intensity : 0.12;
    let energy = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawLines = (t: number) => {
      const mid = height / 2;
      const strands = 5;
      for (let s = 0; s < strands; s++) {
        const alpha = s === 0 ? 0.95 : 0.12 + 0.1 * (strands - s);
        ctx.beginPath();
        ctx.lineWidth = s === 0 ? 1.4 : 0.8;
        ctx.strokeStyle = `rgba(${GOLD[0]},${GOLD[1]},${GOLD[2]},${alpha})`;
        for (let x = 0; x <= width; x += 2) {
          const n = x / width;
          const envelope = Math.sin(Math.PI * n) ** 2;
          const y =
            mid +
            envelope *
              (amp + energy * 0.5) *
              height *
              0.32 *
              (Math.sin(n * (9 + s * 1.7) + t * (0.9 + s * 0.13) + seed) * 0.6 +
                Math.sin(n * (23 - s * 2.1) - t * (1.3 + s * 0.07)) * 0.3 +
                Math.sin(n * 47 + t * 2.1 + s) * 0.1);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const drawBars = (t: number) => {
      const gap = 3;
      const barWidth = 2;
      const count = Math.floor(width / (barWidth + gap));
      const mid = height / 2;
      for (let i = 0; i < count; i++) {
        const n = i / count;
        const envelope = 0.35 + 0.65 * Math.sin(Math.PI * n);
        const wave =
          Math.abs(Math.sin(i * 0.37 + t * 3.1 + seed)) * 0.55 +
          Math.abs(Math.sin(i * 0.11 - t * 1.7)) * 0.35 +
          Math.abs(Math.sin(i * 1.3 + seed * 3)) * 0.1;
        const h = Math.max(2, envelope * wave * (amp + energy * 0.6) * height * 0.9);
        const alpha = 0.35 + 0.65 * envelope;
        ctx.fillStyle = `rgba(${GOLD[0]},${GOLD[1]},${GOLD[2]},${alpha})`;
        ctx.fillRect(i * (barWidth + gap), mid - h / 2, barWidth, h);
      }
    };

    const render = (time: number) => {
      const t = time / 1000;
      const target = stateRef.current.active ? stateRef.current.intensity : 0.08;
      amp += (target - amp) * 0.06;
      if (energyRef?.current) {
        energy = Math.max(energy, energyRef.current);
        energyRef.current = 0;
      }
      energy *= 0.92;
      ctx.clearRect(0, 0, width, height);
      if (variant === "lines") drawLines(t);
      else drawBars(t);
    };

    const loop = (time: number) => {
      if (visible) render(time);
      frame = requestAnimationFrame(loop);
    };

    resize();
    const observer = new ResizeObserver(() => {
      resize();
      if (calm) render(1200);
    });
    observer.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    if (calm) {
      amp = stateRef.current.intensity * 0.7;
      render(1200);
    } else {
      frame = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      io.disconnect();
    };
  }, [variant, calm, energyRef, seed]);

  return <canvas ref={canvasRef} role="img" aria-label={label} className={cn("block h-full w-full", className)} />;
};
