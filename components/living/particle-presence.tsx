"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, MathUtils, Points, ShaderMaterial, Vector3 } from "three";
import { useCalmMotion } from "@/components/shared/providers";
import { cn } from "@/lib/utilities";
import { canUseWebGL, createBeatClock, createStage, heartbeat, lerp, type Rgb } from "./stage";

type Props = {
  /** Image the presence is woven from. Local object/data URLs work; nothing is uploaded. */
  src: string;
  /** 0 = scattered dust, 1 = fully gathered. */
  vitality: number;
  tint?: Rgb;
  bpm?: number;
  /** Where the heart sits on the image (uv, 0..1). The pulse radiates from here. */
  heart?: [number, number];
  /** 1 keeps only luminous pixels (art on black); 0 weaves the whole photograph. */
  selectivity?: number;
  density?: number;
  /** World height of the figure. */
  height?: number;
  /** Receives a `--beat` CSS variable (0..1) every frame, for DOM elements that pulse in sync. */
  beatTarget?: RefObject<HTMLElement | null>;
  label: string;
  className?: string;
};

const VERTEX = /* glsl */ `
uniform float uTime;
uniform float uVitality;
uniform float uWaveR;
uniform float uWaveS;
uniform float uBeat;
uniform float uPixel;
uniform float uSize;
uniform vec3 uHeart;
uniform vec3 uTint;
uniform vec3 uPointer;
attribute vec3 aScatter;
attribute vec3 aColor;
attribute float aSeed;
attribute float aLum;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float start = aSeed * 0.72;
  float a = smoothstep(start, start + 0.28, uVitality);
  float ae = a * a * (3.0 - 2.0 * a);

  vec3 drift = vec3(
    sin(uTime * 0.11 + aSeed * 41.0),
    cos(uTime * 0.09 + aSeed * 29.0) - 0.15,
    sin(uTime * 0.07 + aSeed * 17.0)
  ) * 0.45;
  vec3 p = mix(aScatter + drift, position, ae);

  // A slow breath once gathered.
  p.y += sin(uTime * 0.55) * 0.012 * ae;
  p += (position - uHeart) * 0.004 * sin(uTime * 0.55 + 1.2) * ae;

  // Heartbeat: a contraction around the heart and a wave that rolls outward through the body.
  float d = distance(position, uHeart);
  p += (position - uHeart) * 0.035 * uBeat * exp(-d * 1.6) * ae;
  float ring = exp(-pow((d - uWaveR) * 2.4, 2.0)) * uWaveS * ae;
  p += normalize(position - uHeart + 1e-4) * ring * 0.05;

  // The figure leans away from a touch, then returns.
  vec2 diff = p.xy - uPointer.xy;
  float touch = smoothstep(0.75, 0.0, length(diff)) * uPointer.z * ae;
  p.xy += normalize(diff + 1e-4) * touch * 0.28;
  p.z += touch * 0.25;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float twinkle = 0.65 + 0.35 * sin(uTime * 1.7 + aSeed * 63.0);
  float glow = ring * 1.4 + uBeat * exp(-d * 2.2) * 0.9;
  gl_PointSize = uSize * uPixel * (0.5 + aLum * 0.95) * mix(0.7, 1.0, ae) * (1.0 + glow * 0.6) / -mv.z;

  vec3 ash = vec3(0.5, 0.49, 0.47) * (0.6 + aLum * 0.6);
  vec3 lit = mix(aColor * 1.4, uTint * (0.6 + aLum * 0.8), 0.3);
  vColor = mix(ash, lit, ae) + vec3(1.0, 0.76, 0.42) * glow * 0.55;
  vAlpha = mix(0.18 * twinkle, 0.95, ae) * (0.42 + aLum * 1.15);
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float m = smoothstep(0.5, 0.05, r);
  gl_FragColor = vec4(vColor, vAlpha * m);
}
`;

type Sample = { positions: Float32Array; scatter: Float32Array; colors: Float32Array; seeds: Float32Array; lums: Float32Array; width: number };

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** Turns pixels into particles: brighter pixels are more likely to be chosen and sit closer. */
const sampleImage = (img: HTMLImageElement, density: number, selectivity: number, height: number): Sample => {
  const W = 260;
  const H = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * W));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;

  const weights = new Float32Array(W * H);
  let total = 0;
  for (let i = 0; i < W * H; i++) {
    const lum = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
    let w = lum < 0.05 * selectivity ? 0 : lerp(1, Math.pow(lum, 1.7), selectivity);
    if (selectivity < 0.6) {
      // Photographs dissolve into dust at their edges instead of ending in a hard rectangle.
      const dx = ((i % W) / W - 0.5) * 2;
      const dy = (Math.floor(i / W) / H - 0.5) * 2;
      const r = Math.sqrt(dx * dx * 0.9 + dy * dy * 0.75);
      w *= Math.max(0, Math.min(1, (1.05 - r) * 2.2)) ** 1.5;
    }
    weights[i] = w;
    total += w;
  }
  const k = total > 0 ? density / total : 0;
  const aspect = W / H;
  const width = height * aspect;

  const pos: number[] = [];
  const sca: number[] = [];
  const col: number[] = [];
  const seeds: number[] = [];
  const lums: number[] = [];
  for (let i = 0; i < W * H; i++) {
    let expected = weights[i] * k;
    while (expected > 0) {
      if (Math.random() < Math.min(1, expected)) {
        const x = i % W;
        const y = Math.floor(i / W);
        const r = data[i * 4] / 255;
        const g = data[i * 4 + 1] / 255;
        const b = data[i * 4 + 2] / 255;
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const u = (x + Math.random()) / W;
        const v = (y + Math.random()) / H;
        pos.push((u - 0.5) * width, (0.5 - v) * height, (lum - 0.45) * 0.9 + (Math.random() - 0.5) * 0.1);
        // Scattered: drifting dust in a wide, low shell around the figure.
        const theta = Math.random() * Math.PI * 2;
        const radius = 2.6 + Math.random() * 4.2;
        sca.push(Math.cos(theta) * radius, (Math.random() - 0.65) * 4.5, Math.sin(theta) * radius * 0.6 - 1);
        col.push(r, g, b);
        seeds.push(Math.random());
        lums.push(lum);
      }
      expected -= 1;
    }
  }
  return {
    positions: new Float32Array(pos),
    scatter: new Float32Array(sca),
    colors: new Float32Array(col),
    seeds: new Float32Array(seeds),
    lums: new Float32Array(lums),
    width,
  };
};

export const ParticlePresence = ({
  src,
  vitality,
  tint = [0.95, 0.74, 0.42],
  bpm = 0,
  heart = [0.5, 0.62],
  selectivity = 1,
  density,
  height = 3.2,
  beatTarget,
  label,
  className,
}: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const calm = useCalmMotion();
  const [fallback, setFallback] = useState(false);
  const live = useRef({ vitality, tint, bpm });
  const renderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    live.current = { vitality, tint, bpm };
    renderRef.current?.();
  }, [vitality, tint, bpm]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!canUseWebGL()) {
      queueMicrotask(() => setFallback(true));
      return;
    }
    let disposed = false;
    const stage = createStage(container, { still: calm });
    const group = new Group();
    stage.scene.add(group);

    const uniforms = {
      uTime: { value: 0 },
      uVitality: { value: calm ? live.current.vitality : 0 },
      uWaveR: { value: 0 },
      uWaveS: { value: 0 },
      uBeat: { value: 0 },
      uPixel: { value: stage.renderer.getPixelRatio() },
      uSize: { value: 19 },
      uHeart: { value: new Vector3() },
      uTint: { value: new Vector3(...live.current.tint) },
      uPointer: { value: new Vector3(0, 0, 0) },
    };
    const clock = createBeatClock();

    loadImage(src)
      .then((img) => {
        if (disposed) return;
        const count = density ?? (window.innerWidth < 640 ? 14000 : 30000);
        const sample = sampleImage(img, count, selectivity, height);
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", new BufferAttribute(sample.positions, 3));
        geometry.setAttribute("aScatter", new BufferAttribute(sample.scatter, 3));
        geometry.setAttribute("aColor", new BufferAttribute(sample.colors, 3));
        geometry.setAttribute("aSeed", new BufferAttribute(sample.seeds, 1));
        geometry.setAttribute("aLum", new BufferAttribute(sample.lums, 1));
        const material = new ShaderMaterial({
          uniforms,
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
        });
        uniforms.uHeart.value.set((heart[0] - 0.5) * sample.width, (0.5 - heart[1]) * height, 0.2);
        group.add(new Points(geometry, material));

        const fit = (aspect: number) => {
          const vFov = MathUtils.degToRad(stage.camera.fov);
          const byHeight = (height * 0.62) / Math.tan(vFov / 2);
          const byWidth = (sample.width * 0.62) / Math.tan(vFov / 2) / aspect;
          return Math.max(byHeight, byWidth);
        };

        stage.start(({ time, delta, pointer }) => {
          const target = live.current;
          const ease = delta === 0 ? 1 : 1 - Math.exp(-delta * 0.9);
          uniforms.uTime.value = time;
          uniforms.uVitality.value += (target.vitality - uniforms.uVitality.value) * ease;
          const t = uniforms.uTint.value;
          t.set(lerp(t.x, target.tint[0], ease), lerp(t.y, target.tint[1], ease), lerp(t.z, target.tint[2], ease));

          const phase = calm ? -1 : clock(target.bpm, delta);
          const env = phase < 0 ? 0 : heartbeat(phase);
          uniforms.uBeat.value = env * Math.min(1, uniforms.uVitality.value * 1.4);
          uniforms.uWaveR.value = phase < 0 ? 0 : phase * 3.6;
          uniforms.uWaveS.value = phase < 0 ? 0 : Math.pow(1 - phase, 1.6) * uniforms.uVitality.value;
          beatTarget?.current?.style.setProperty("--beat", uniforms.uBeat.value.toFixed(3));

          stage.camera.position.z = fit(stage.camera.aspect);
          const halfH = Math.tan(MathUtils.degToRad(stage.camera.fov) / 2) * stage.camera.position.z;
          uniforms.uPointer.value.set(pointer.x * halfH * stage.camera.aspect, pointer.y * halfH, pointer.active);
          group.rotation.y = pointer.x * 0.22 + Math.sin(time * 0.08) * 0.06;
          group.rotation.x = -pointer.y * 0.08;
        });
        renderRef.current = stage.render;
      })
      .catch(() => !disposed && setFallback(true));

    return () => {
      disposed = true;
      renderRef.current = null;
      stage.dispose();
    };
    // Rebuild only when the source image or density settings change; live values flow through `live`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, selectivity, density, height, calm]);

  return (
    <div ref={containerRef} role="img" aria-label={label} className={cn("overflow-hidden", className)}>
      {fallback && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 size-full object-contain opacity-70" style={{ filter: `blur(${(1 - vitality) * 10}px) grayscale(${1 - vitality})` }} />
      )}
    </div>
  );
};
