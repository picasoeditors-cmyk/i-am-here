"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  LineBasicMaterial,
  LineLoop,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";
import { useCalmMotion } from "@/components/shared/providers";
import { cn } from "@/lib/utilities";
import { canUseWebGL, createBeatClock, createStage, heartbeat, lerp, type Rgb } from "./stage";

type Props = {
  vitality: number;
  tint?: Rgb;
  bpm?: number;
  rings?: boolean;
  beatTarget?: RefObject<HTMLElement | null>;
  label: string;
  className?: string;
};

const VERTEX = /* glsl */ `
uniform float uTime;
uniform float uVitality;
uniform float uBeat;
uniform float uWaveR;
uniform float uWaveS;
uniform float uPixel;
uniform vec3 uTint;
attribute vec3 aScatter;
attribute float aSeed;
attribute float aShell;
varying vec3 vColor;
varying float vAlpha;

void main() {
  float start = aSeed * 0.75;
  float a = smoothstep(start, start + 0.25, uVitality);
  float ae = a * a * (3.0 - 2.0 * a);
  vec3 drift = vec3(sin(uTime * 0.2 + aSeed * 37.0), cos(uTime * 0.17 + aSeed * 23.0), sin(uTime * 0.13 + aSeed * 11.0)) * 0.3;
  vec3 p = mix(aScatter + drift, position, ae);

  float d = length(position);
  p *= 1.0 + uBeat * 0.075 * ae;
  float ring = exp(-pow((d - uWaveR) * 3.5, 2.0)) * uWaveS * ae;
  p += normalize(position + 1e-4) * ring * 0.06;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float glow = ring + uBeat * 0.5;
  gl_PointSize = uPixel * (8.0 + aShell * 9.0) * mix(0.6, 1.0, ae) * (1.0 + glow * 0.5) / -mv.z;

  vec3 ash = vec3(0.46, 0.45, 0.44);
  vec3 lit = uTint * (0.7 + aShell * 0.55) + uTint * glow * 0.6;
  vColor = mix(ash, lit, ae);
  float twinkle = 0.6 + 0.4 * sin(uTime * 2.1 + aSeed * 71.0);
  vAlpha = mix(0.15 * twinkle, 0.32 + aShell * 0.42, ae);
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.05, r));
}
`;

/** Taubin's heart surface: (x² + 9/4 y² + z² − 1)³ − x²z³ − 9/80 y²z³ = 0, with z as "up". */
const heartField = (x: number, y: number, z: number) => {
  const a = x * x + 2.25 * y * y + z * z - 1;
  return a * a * a - x * x * z * z * z - 0.1125 * y * y * z * z * z;
};

const buildHeart = (count: number) => {
  const pos: number[] = [];
  const sca: number[] = [];
  const seeds: number[] = [];
  const shell: number[] = [];
  let guard = 0;
  while (seeds.length < count && guard++ < count * 60) {
    const x = (Math.random() * 2 - 1) * 1.25;
    const y = (Math.random() * 2 - 1) * 0.85;
    const z = (Math.random() * 2 - 1) * 1.35;
    const f = heartField(x, y, z);
    if (f > 0) continue;
    const surface = f > -0.035;
    if (!surface && Math.random() > 0.12) continue;
    // Map so the heart stands upright and faces the camera.
    pos.push(x * 1.05, z * 1.05 + 0.05, y * 1.05);
    const theta = Math.random() * Math.PI * 2;
    const r = 2.2 + Math.random() * 3.2;
    sca.push(Math.cos(theta) * r, (Math.random() - 0.5) * 4, Math.sin(theta) * r * 0.5);
    seeds.push(Math.random());
    shell.push(surface ? 1 : 0);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("aScatter", new BufferAttribute(new Float32Array(sca), 3));
  geometry.setAttribute("aSeed", new BufferAttribute(new Float32Array(seeds), 1));
  geometry.setAttribute("aShell", new BufferAttribute(new Float32Array(shell), 1));
  return geometry;
};

const orbit = (rx: number, ry: number, opacity: number) => {
  const points: number[] = [];
  for (let i = 0; i < 160; i++) {
    const t = (i / 160) * Math.PI * 2;
    points.push(Math.cos(t) * rx, 0, Math.sin(t) * ry);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  return new LineLoop(geometry, new LineBasicMaterial({ color: 0xd9ad6a, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false }));
};

export const ParticleHeart = ({ vitality, tint = [0.94, 0.72, 0.42], bpm = 0, rings = true, beatTarget, label, className }: Props) => {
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
    const stage = createStage(container, { still: calm, z: 6.2 });
    const group = new Group();
    stage.scene.add(group);
    const uniforms = {
      uTime: { value: 0 },
      uVitality: { value: calm ? live.current.vitality : 0 },
      uBeat: { value: 0 },
      uWaveR: { value: 0 },
      uWaveS: { value: 0 },
      uPixel: { value: stage.renderer.getPixelRatio() },
      uTint: { value: new Vector3(...live.current.tint) },
    };
    const material = new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    group.add(new Points(buildHeart(window.innerWidth < 640 ? 5500 : 9000), material));

    const ringA = orbit(1.9, 1.9, 0.32);
    const ringB = orbit(2.35, 2.35, 0.14);
    ringA.rotation.set(1.2, 0.2, 0.35);
    ringB.rotation.set(1.35, -0.4, -0.5);
    if (rings) group.add(ringA, ringB);
    const clock = createBeatClock();

    stage.start(({ time, delta, pointer }) => {
      const target = live.current;
      const ease = delta === 0 ? 1 : 1 - Math.exp(-delta * 1.1);
      uniforms.uTime.value = time;
      uniforms.uVitality.value += (target.vitality - uniforms.uVitality.value) * ease;
      const t = uniforms.uTint.value;
      t.set(lerp(t.x, target.tint[0], ease), lerp(t.y, target.tint[1], ease), lerp(t.z, target.tint[2], ease));
      const phase = calm ? -1 : clock(target.bpm, delta);
      const env = phase < 0 ? 0 : heartbeat(phase);
      uniforms.uBeat.value = env * Math.min(1, uniforms.uVitality.value * 1.3);
      uniforms.uWaveR.value = phase < 0 ? 0 : phase * 2.6;
      uniforms.uWaveS.value = phase < 0 ? 0 : Math.pow(1 - phase, 1.8) * uniforms.uVitality.value;
      beatTarget?.current?.style.setProperty("--beat", uniforms.uBeat.value.toFixed(3));
      group.rotation.y = time * 0.12 + pointer.x * 0.35;
      group.rotation.x = -pointer.y * 0.15;
      ringA.rotation.z = 0.35 + time * 0.05;
      ringB.rotation.z = -0.5 - time * 0.035;
      (ringA.material as LineBasicMaterial).opacity = 0.08 + uniforms.uVitality.value * 0.26 + uniforms.uBeat.value * 0.12;
      (ringB.material as LineBasicMaterial).opacity = 0.04 + uniforms.uVitality.value * 0.1;
    });
    renderRef.current = stage.render;

    return () => {
      renderRef.current = null;
      stage.dispose();
    };
    // Live values (vitality, colour, bpm, beat target) flow through refs; rebuild only for these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calm, rings]);

  return (
    <div ref={containerRef} role="img" aria-label={label} className={cn("overflow-hidden", className)}>
      {fallback && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="size-24 rounded-full bg-gold/20 blur-2xl" style={{ opacity: 0.3 + vitality * 0.7 }} />
        </div>
      )}
    </div>
  );
};
