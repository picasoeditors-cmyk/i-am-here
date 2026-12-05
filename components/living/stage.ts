import { PerspectiveCamera, Scene, WebGLRenderer } from "three";

export type Rgb = [number, number, number];

export type FrameInfo = {
  time: number;
  delta: number;
  /** Pointer in normalised device coordinates (-1..1), smoothed. */
  pointer: { x: number; y: number; active: number };
};

export type Stage = {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  start: (frame: (info: FrameInfo) => void) => void;
  /** Renders one frame immediately (used in reduced-motion mode when inputs change). */
  render: () => void;
  dispose: () => void;
};

/** True when WebGL can run here. Rendering falls back to the static poster otherwise. */
export const canUseWebGL = () => {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

/**
 * A self-managing three.js stage: sizing, device-pixel-ratio cap, pointer tracking, and pausing while
 * off-screen or in a background tab. With `still`, it renders a single frame per resize (reduced motion).
 */
export const createStage = (container: HTMLElement, { fov = 35, z = 6, still = false } = {}): Stage => {
  const renderer = new WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.set(0, 0, z);

  const pointer = { x: 0, y: 0, active: 0 };
  const target = { x: 0, y: 0, active: 0 };
  let frame: ((info: FrameInfo) => void) | null = null;
  let raf = 0;
  let visible = true;
  let last = performance.now();
  let time = 0;

  const renderOnce = () => {
    frame?.({ time, delta: 0, pointer });
    renderer.render(scene, camera);
  };

  const resize = () => {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (still) renderOnce();
  };

  const onPointer = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    target.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    target.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    target.active = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom ? 1 : 0;
  };

  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || document.hidden) return;
    time += delta;
    const ease = 1 - Math.exp(-delta * 4);
    pointer.x += (target.x - pointer.x) * ease;
    pointer.y += (target.y - pointer.y) * ease;
    pointer.active += (target.active - pointer.active) * ease;
    frame?.({ time, delta, pointer });
    renderer.render(scene, camera);
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: "120px" });
  io.observe(container);
  window.addEventListener("pointermove", onPointer, { passive: true });

  return {
    scene,
    camera,
    renderer,
    start(cb) {
      frame = cb;
      resize();
      if (still) renderOnce();
      else raf = requestAnimationFrame(loop);
    },
    render: renderOnce,
    dispose() {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((object) => {
        const mesh = object as { geometry?: { dispose(): void }; material?: { dispose(): void } };
        mesh.geometry?.dispose();
        mesh.material?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
};

/**
 * Heartbeat envelope for a beat phase (0..1): a sharp "lub" and a softer "dub".
 * Returns 0..1, used to drive scale, glow and the pulse wave.
 */
export const heartbeat = (phase: number) => {
  const lub = Math.exp(-(((phase - 0.02) / 0.045) ** 2));
  const dub = Math.exp(-(((phase - 0.2) / 0.055) ** 2)) * 0.62;
  return Math.min(1, lub + dub);
};

/** Advances a beat clock with a smoothly changing BPM. Returns phase 0..1 (or -1 when the heart is still). */
export const createBeatClock = () => {
  let phase = 0;
  let bpm = 0;
  return (targetBpm: number, delta: number) => {
    bpm += (targetBpm - bpm) * (1 - Math.exp(-delta * 1.2));
    if (bpm < 4) return -1;
    phase = (phase + (delta * bpm) / 60) % 1;
    return phase;
  };
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
