import { cn } from "@/lib/utilities";

/**
 * A "memory plate": an abstract, softly lit composition that stands in for a
 * photograph. The demo deliberately uses no real photographs of people.
 */

const PALETTES = [
  { sky: ["#3b2a1c", "#c9a063"], ground: "#1a130d", sun: "#f2d7a6" }, // late summer
  { sky: ["#1d2629", "#7d8f8c"], ground: "#0f1413", sun: "#e6e1cf" }, // sea mist
  { sky: ["#2b1a1f", "#b07a6a"], ground: "#140c0e", sun: "#f0c8a8" }, // dusk rose
  { sky: ["#23231a", "#9c9466"], ground: "#11110c", sun: "#ebe2b8" }, // allotment
  { sky: ["#1b1d26", "#6d6f8a"], ground: "#0c0d12", sun: "#d9d6e8" }, // winter blue
  { sky: ["#2e2116", "#d0a774"], ground: "#17100a", sun: "#fbe6c2" }, // kitchen lamp
];

const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type PlateProps = {
  seed: number;
  className?: string;
  caption?: string;
  rounded?: boolean;
  label?: string;
};

export const Plate = ({ seed, className, caption, rounded = true, label }: PlateProps) => {
  const rand = mulberry32(seed * 9973);
  const palette = PALETTES[seed % PALETTES.length];
  const sunX = 20 + rand() * 60;
  const sunY = 22 + rand() * 30;
  const horizon = 56 + rand() * 18;
  const tilt = (rand() - 0.5) * 4;
  const shapes = Array.from({ length: 3 }, () => ({
    x: rand() * 100,
    w: 18 + rand() * 40,
    h: 6 + rand() * 18,
    o: 0.25 + rand() * 0.4,
  }));

  return (
    <figure
      role="img"
      aria-label={label ?? caption ?? "Abstract memory illustration"}
      className={cn("relative isolate overflow-hidden bg-ink-3", rounded && "rounded-lg", className)}
    >
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(180deg, ${palette.sky[0]} 0%, ${palette.sky[1]} ${horizon}%, ${palette.ground} ${horizon + 0.5}%, ${palette.ground} 100%)` }}
      />
      <div
        className="absolute rounded-full blur-2xl"
        style={{
          left: `${sunX}%`,
          top: `${sunY}%`,
          width: "38%",
          aspectRatio: "1",
          transform: "translate(-50%, -50%)",
          background: `radial-gradient(circle, ${palette.sun} 0%, transparent 65%)`,
          opacity: 0.75,
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          left: `${sunX}%`,
          top: `${sunY}%`,
          width: "7%",
          aspectRatio: "1",
          transform: "translate(-50%, -50%)",
          background: palette.sun,
          opacity: 0.85,
          filter: "blur(1px)",
        }}
      />
      {shapes.map((s, i) => (
        <div
          key={i}
          className="absolute rounded-t-[50%] blur-[2px]"
          style={{
            left: `${s.x - s.w / 2}%`,
            top: `${horizon - s.h + 0.6}%`,
            width: `${s.w}%`,
            height: `${s.h}%`,
            background: palette.ground,
            opacity: s.o + 0.4,
            transform: `rotate(${tilt}deg)`,
          }}
        />
      ))}
      <div
        className="absolute inset-x-0"
        style={{
          top: `${horizon}%`,
          height: "22%",
          background: `linear-gradient(180deg, ${palette.sun}22, transparent)`,
          filter: "blur(6px)",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.65)_100%)]" />
      <div
        className="absolute inset-0 opacity-30 mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />
      {caption && (
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2.5 pt-8 font-hand text-lg leading-none text-cream/90">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};
