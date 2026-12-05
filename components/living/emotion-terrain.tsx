"use client";

import { useEffect, useRef } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from "three";
import { useCalmMotion } from "@/components/shared/providers";
import { cn } from "@/lib/utilities";
import { canUseWebGL, createStage, type Rgb } from "./stage";

export type TerrainPeak = { x: number; height: number; color: Rgb };

const VERTEX = /* glsl */ `
uniform float uTime;
uniform float uScan;
uniform float uPixel;
attribute vec3 aColor;
attribute float aSeed;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 p = position;
  p.y += sin(uTime * 0.6 + p.x * 1.3 + p.z * 2.0) * 0.025 * (0.3 + p.y);
  float scan = exp(-pow((p.x - uScan) * 3.0, 2.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPixel * (5.0 + p.y * 6.0 + scan * 5.0) / -mv.z;
  vColor = mix(vec3(0.72), aColor, clamp(p.y * 1.4, 0.0, 1.0)) + vec3(1.0, 0.82, 0.55) * scan * 0.5;
  vAlpha = (0.12 + clamp(p.y, 0.0, 1.0) * 0.75 + scan * 0.3) * (0.6 + aSeed * 0.4);
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.0, r));
}
`;

const buildTerrain = (peaks: TerrainPeak[], cols: number, rows: number) => {
  const pos = new Float32Array(cols * rows * 3);
  const col = new Float32Array(cols * rows * 3);
  const seed = new Float32Array(cols * rows);
  const W = 9;
  const D = 3.2;
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const v = r / (rows - 1);
      const x = (u - 0.5) * W + (Math.random() - 0.5) * 0.04;
      const z = (v - 0.5) * D + (Math.random() - 0.5) * 0.04;
      // Each memory is its own summit: take the tallest contribution, plus a little of the rest.
      let top = 0;
      let sum = 0;
      const color: Rgb = [0, 0, 0];
      let weight = 0;
      for (const peak of peaks) {
        const dx = (u - peak.x) * 16;
        const dz = (v - 0.45) * 3.6;
        const g = Math.exp(-(dx * dx) / 0.45 - (dz * dz) / 1.2) * peak.height;
        top = Math.max(top, g);
        sum += g;
        weight += g;
        for (let k = 0; k < 3; k++) color[k] += peak.color[k] * g;
      }
      let h = top * 0.8 + sum * 0.025;
      // Fine ridges so the land reads as data, not a smooth hill.
      h += Math.abs(Math.sin(u * 61 + v * 7) * Math.sin(u * 23 - v * 13)) * 0.05 * (0.3 + h);
      pos.set([x, Math.min(h, 1.5), z], i * 3);
      col.set(weight > 0 ? color.map((n) => n / weight) : [0.7, 0.7, 0.7], i * 3);
      seed[i] = Math.random();
      i++;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setAttribute("aColor", new BufferAttribute(col, 3));
  geometry.setAttribute("aSeed", new BufferAttribute(seed, 1));
  return geometry;
};

/** A landscape of a life: every shared memory raises the ground by its emotional weight. */
export const EmotionTerrain = ({ peaks, label, className }: { peaks: TerrainPeak[]; label: string; className?: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const calm = useCalmMotion();
  const key = JSON.stringify(peaks.map((p) => [p.x.toFixed(3), p.height.toFixed(2), p.color.map((n) => n.toFixed(2))]));

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !canUseWebGL()) return;
    const parsed = JSON.parse(key) as [string, string, string[]][];
    const list: TerrainPeak[] = parsed.map(([x, h, c]) => ({ x: Number(x), height: Number(h), color: c.map(Number) as Rgb }));
    const stage = createStage(container, { still: calm, fov: 32, z: 7 });
    stage.camera.position.set(0, 2.1, 6.4);
    stage.camera.lookAt(0, 0.35, 0);
    const uniforms = { uTime: { value: 0 }, uScan: { value: -5 }, uPixel: { value: stage.renderer.getPixelRatio() } };
    const small = window.innerWidth < 640;
    const points = new Points(
      buildTerrain(list, small ? 150 : 240, small ? 40 : 64),
      new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: AdditiveBlending }),
    );
    stage.scene.add(points);
    stage.start(({ time, pointer }) => {
      uniforms.uTime.value = time;
      uniforms.uScan.value = ((time * 0.6) % 12) - 6;
      points.rotation.y = pointer.x * 0.08;
    });
    return () => stage.dispose();
  }, [key, calm]);

  return <div ref={containerRef} role="img" aria-label={label} className={cn("relative overflow-hidden", className)} />;
};
