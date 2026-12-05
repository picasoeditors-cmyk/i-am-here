"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { EmotionTerrain } from "@/components/living/emotion-terrain";
import { ParticleHeart } from "@/components/living/particle-heart";
import { ParticlePresence } from "@/components/living/particle-presence";
import type { Rgb } from "@/components/living/stage";
import { useLimbic } from "@/components/living/use-limbic";
import { useCalmMotion } from "@/components/shared/providers";
import { Logo } from "@/components/shared/ui";
import { respond } from "@/lib/companion/engine";
import { seedMemorial, seedMemories } from "@/lib/demo-data/eleanor";
import {
  AFFECT_COLOR,
  AFFECT_LABEL,
  AFFECTS,
  affectColor,
  blendAffects,
  heartRate,
  LIMBIC_DISCLOSURE,
  memoryAffect,
  type AffectName,
} from "@/lib/limbic/simulator";
import { cn, withBase } from "@/lib/utilities";
import type { CompanionReply } from "@/types";

const SEED_EPOCH = Date.parse("2026-01-01T09:00:00.000Z");
const EASE = [0.22, 1, 0.36, 1] as const;
const GOLD: Rgb = [0.94, 0.72, 0.42];

const useScrollNumber = (value: MotionValue<number>) => {
  const [n, setN] = useState(0);
  useMotionValueEvent(value, "change", setN);
  return n;
};

const useDemo = () => {
  const memorial = useMemo(() => seedMemorial(SEED_EPOCH), []);
  const memories = useMemo(() => seedMemories(SEED_EPOCH), []);
  return { memorial, memories };
};

/** A tiny live readout: a dot that beats with the page, and the numbers behind it. */
const Vitals = ({ bpm, presence, className }: { bpm: number; presence: number; className?: string }) => (
  <div className={cn("flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.25em] text-muted", className)}>
    <span className="relative flex size-2">
      <span className="absolute inset-0 rounded-full bg-gold" style={{ transform: "scale(calc(1 + var(--beat, 0) * 1.6))", opacity: "calc(0.35 + var(--beat, 0) * 0.65)" }} />
    </span>
    <span className="tabular-nums text-cream-dim">{bpm > 0 ? bpm : "—"}</span> bpm
    <span className="h-px w-6 bg-line" />
    presence <span className="tabular-nums text-cream-dim">{Math.round(presence * 100)}%</span>
  </div>
);

export const LivingHeader = () => (
  <motion.header
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ delay: 2.4, duration: 2 }}
    className="fixed inset-x-0 top-0 z-40 mix-blend-difference"
  >
    <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8" aria-label="Main">
      <Link href="/" aria-label="I AM HERE — home">
        <Logo />
      </Link>
      <div className="flex items-center gap-6 text-[11px] uppercase tracking-[0.3em] text-cream-dim">
        <Link href="/app" className="hidden transition hover:text-cream sm:inline">
          Archive
        </Link>
        <Link href="/begin" className="transition hover:text-cream">
          Begin
        </Link>
      </div>
    </nav>
  </motion.header>
);

/* 01 — A figure gathers itself out of dust. */
export const Prologue = () => {
  const ref = useRef<HTMLElement>(null);
  const beatRef = useRef<HTMLDivElement>(null);
  const [awake, setAwake] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const progress = useScrollNumber(scrollYProgress);
  const textOpacity = useTransform(scrollYProgress, [0, 0.45], [1, 0]);
  const textY = useTransform(scrollYProgress, [0, 0.45], [0, -40]);

  useEffect(() => {
    const t = window.setTimeout(() => setAwake(0.72), 500);
    return () => window.clearTimeout(t);
  }, []);

  const vitality = Math.min(1, awake + progress * 0.55);
  const bpm = awake ? Math.round(44 + vitality * 16) : 0;

  return (
    <section ref={ref} className="relative h-[150svh]" aria-label="Prologue">
      <div ref={beatRef} className="sticky top-0 h-svh overflow-hidden bg-ink">
        <ParticlePresence
          src={withBase("/images/presence-sample.jpg")}
          vitality={vitality}
          bpm={bpm}
          heart={[0.6, 0.84]}
          selectivity={0.55}
          height={3.6}
          tint={GOLD}
          beatTarget={beatRef}
          label="A human figure woven from thousands of particles, gathering itself out of drifting dust"
          className="absolute inset-0"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(ellipse at 58% 78%, rgba(201,160,99,0.18), transparent 45%)", opacity: "calc(0.2 + var(--beat, 0) * 0.8)" }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,#0a0a0a_95%)]" />

        <motion.div style={{ opacity: textOpacity, y: textY }} className="absolute inset-x-0 bottom-0 px-6 pb-16 sm:px-12 sm:pb-20">
          <motion.p
            initial={{ opacity: 0, letterSpacing: "0.9em" }}
            animate={{ opacity: 1, letterSpacing: "0.55em" }}
            transition={{ delay: 1.2, duration: 3, ease: EASE }}
            className="text-[10px] uppercase text-muted"
          >
            I am here
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, filter: "blur(14px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ delay: 2, duration: 3.2, ease: EASE }}
            className="mt-5 max-w-3xl font-serif text-[clamp(2.6rem,7vw,6rem)] font-normal italic leading-[0.98] text-cream/90"
          >
            Some people
            <br />
            never really leave.
          </motion.h1>
          <Vitals bpm={bpm} presence={vitality} className="mt-10" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 4.5, duration: 2 }}
          className="absolute bottom-8 right-8 hidden h-16 w-px overflow-hidden bg-line sm:block"
          aria-hidden
        >
          <motion.span className="block h-6 w-px bg-gold" animate={{ y: [-24, 64] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} />
        </motion.div>
      </div>
    </section>
  );
};

/* 02 — A hand behind frosted glass. The glass slowly clears. */
export const Absence = () => {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const blur = useTransform(scrollYProgress, [0, 0.75], [28, 3]);
  const frost = useTransform(blur, (b) => `blur(${b}px) saturate(${1 - b / 60})`);
  const veil = useTransform(scrollYProgress, [0, 0.75], [0.42, 0.04]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.12, 1]);
  const lineA = useTransform(scrollYProgress, [0.12, 0.26, 0.46, 0.54], [0, 1, 1, 0]);
  const lineB = useTransform(scrollYProgress, [0.56, 0.7, 0.95, 1], [0, 1, 1, 1]);

  return (
    <section ref={ref} className="relative h-[260svh] bg-ink" aria-label="Absence">
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div style={{ scale }} className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase("/images/reach.jpg")} alt="A hand reaching out from behind frosted glass, a figure blurred beyond it" className="size-full object-cover object-[50%_45%]" />
        </motion.div>
        <motion.div style={{ backdropFilter: frost, WebkitBackdropFilter: frost }} className="absolute inset-0" />
        <motion.div style={{ opacity: veil }} className="absolute inset-0 bg-[#e9e6e0]" />
        <div className="beat-glow pointer-events-none absolute left-1/2 top-[56%] size-[38vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,214,150,0.45),transparent_65%)] mix-blend-screen" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#0a0a0a_0%,transparent_18%,transparent_75%,#0a0a0a_100%)]" />

        <div className="absolute inset-x-0 bottom-[14%] px-6 text-center">
          <motion.p style={{ opacity: lineA }} className="font-serif text-[clamp(1.8rem,4.4vw,3.6rem)] italic text-ink/85 [text-shadow:0_0_40px_rgba(255,255,255,0.5)]">
            You still reach for them.
          </motion.p>
        </div>
        <div className="absolute inset-x-0 bottom-[14%] px-6 text-center">
          <motion.p style={{ opacity: lineB }} className="font-serif text-[clamp(1.8rem,4.4vw,3.6rem)] italic text-cream [text-shadow:0_2px_40px_rgba(0,0,0,0.6)]">
            Sometimes, they reach back.
          </motion.p>
        </div>
      </div>
    </section>
  );
};

const FRAGMENT_IDS = ["m_bicycle", "m_october", "m_lemon", "m_wedding", "m_radio", "m_sundays", "m_glasses", "m_voicemail"];

const Fragment = ({ text, color, index, total, progress }: { text: string; color: Rgb; index: number; total: number; progress: MotionValue<number> }) => {
  const start = 0.06 + (index / total) * 0.68;
  const end = start + 0.14;
  const angle = (index / total) * Math.PI * 2 + 0.6;
  const fromX = Math.cos(angle) * 44;
  const fromY = Math.sin(angle) * 34;
  const x = useTransform(progress, [start, end], [`${fromX}vw`, "0vw"]);
  const y = useTransform(progress, [start, end], [`${fromY}vh`, "0vh"]);
  const opacity = useTransform(progress, [start - 0.04, start + 0.02, end - 0.03, end], [0, 1, 0.9, 0]);
  const scale = useTransform(progress, [start, end], [1, 0.4]);
  const blur = useTransform(progress, [end - 0.05, end], ["blur(0px)", "blur(6px)"]);
  return (
    <motion.p
      style={{ x, y, opacity, scale, filter: blur, color: `rgb(${color.map((c) => Math.round(c * 255)).join(",")})` }}
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-serif text-lg italic sm:text-2xl"
    >
      {text}
    </motion.p>
  );
};

/* 03 — Memories drift in. The heart starts. */
export const Gathering = () => {
  const ref = useRef<HTMLElement>(null);
  const beatRef = useRef<HTMLDivElement>(null);
  const { memories } = useDemo();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const progress = useScrollNumber(scrollYProgress);
  const fragments = useMemo(
    () =>
      FRAGMENT_IDS.map((id) => memories.find((m) => m.id === id))
        .filter((m) => !!m)
        .map((m) => ({ text: m.title, affect: memoryAffect(m) })),
    [memories],
  );
  const total = fragments.length;
  const arrived = fragments.filter((_, i) => progress >= 0.06 + (i / total) * 0.68 + 0.14).length;
  const blended = blendAffects(fragments.slice(0, Math.max(1, arrived)).map((f) => f.affect));
  const vitality = arrived === 0 ? 0.04 : 0.1 + (arrived / total) * 0.9;
  const bpm = arrived === 0 ? 0 : heartRate(blended, vitality);
  const tint = arrived === 0 ? ([0.6, 0.58, 0.55] as Rgb) : affectColor(blended);
  const photos = useTransform(scrollYProgress, [0, 1], [1.15, 1]);
  const finale = useTransform(scrollYProgress, [0.84, 0.92], [0, 1]);

  return (
    <section ref={ref} className="relative h-[420svh] bg-ink" aria-label="Every memory, a heartbeat">
      <div ref={beatRef} className="sticky top-0 h-svh overflow-hidden">
        <motion.div style={{ scale: photos }} className="absolute inset-0 opacity-[0.16] mix-blend-screen">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase("/images/photographs.jpg")} alt="" className="size-full object-cover blur-[2px]" />
        </motion.div>
        <ParticleHeart
          vitality={vitality}
          bpm={bpm}
          tint={tint}
          beatTarget={beatRef}
          label="A heart made of light particles. It is still and grey until memories arrive, then begins to beat."
          className="absolute inset-0"
        />
        {fragments.map((f, i) => (
          <Fragment key={f.text} text={f.text} color={affectColor(f.affect)} index={i} total={total} progress={scrollYProgress} />
        ))}
        <div className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-3">
          <Vitals bpm={bpm} presence={vitality} />
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-2">
            {arrived} / {total} memories
          </p>
        </div>
        <motion.p style={{ opacity: finale }} className="absolute inset-x-0 top-[14%] text-center font-serif text-[clamp(1.8rem,4vw,3.2rem)] italic text-cream">
          Every memory, a heartbeat.
        </motion.p>
      </div>
    </section>
  );
};

/* 04 — The Limbic System Simulator. */
export const Limbic = () => {
  const { memories } = useDemo();
  const limbic = useLimbic(memories);
  const [selected, setSelected] = useState<AffectName>(limbic.dominant);
  const strongest = useMemo(() => {
    let best = memories[0];
    for (const m of memories) if ((limbic.perMemory.get(m.id)?.[selected] ?? 0) * (limbic.perMemory.get(m.id)?.intensity ?? 0) > (limbic.perMemory.get(best.id)?.[selected] ?? 0) * (limbic.perMemory.get(best.id)?.intensity ?? 0)) best = m;
    return best;
  }, [memories, limbic, selected]);
  const [r, g, b] = AFFECT_COLOR[selected].map((c) => Math.round(c * 255));

  return (
    <section id="limbic" className="relative overflow-hidden bg-[#050505] pt-32" aria-labelledby="limbic-title">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:28px_28px]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={withBase("/images/spine.jpg")}
        alt=""
        className="pointer-events-none absolute left-0 top-0 h-full w-[46%] object-cover opacity-30 mix-blend-screen [mask-image:linear-gradient(90deg,black,transparent)]"
      />

      <div className="relative mx-auto grid max-w-7xl gap-16 px-6 sm:px-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.5 }}
            className="font-mono text-[10px] uppercase tracking-[0.4em] text-gold"
          >
            Limbic System Simulator · v0.1
          </motion.p>
          <motion.h2
            id="limbic-title"
            initial={{ opacity: 0, filter: "blur(12px)", y: 20 }}
            whileInView={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 2, ease: EASE }}
            className="mt-8 font-serif text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.95] text-cream"
          >
            Not a chatbot.
            <br />
            <span className="italic text-cream-dim">A memory with a pulse.</span>
          </motion.h2>
          <p className="mt-8 max-w-md text-sm leading-relaxed text-muted">
            It weighs the joy, warmth, longing, sorrow and calm inside every shared memory — and lets the archive breathe with it.
          </p>
          <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-2">{LIMBIC_DISCLOSURE}</p>
        </div>

        <div className="self-end rounded-[28px] border border-white/[0.06] bg-black/40 p-6 backdrop-blur-md sm:p-8">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.25em] text-muted">
            <span>Emotional signature</span>
            <span className="tabular-nums">{limbic.bpm} bpm</span>
          </div>
          <ul className="mt-6 space-y-1" role="radiogroup" aria-label="Affect">
            {AFFECTS.map((name) => {
              const value = limbic.signature[name];
              const active = name === selected;
              const [cr, cg, cb] = AFFECT_COLOR[name].map((c) => Math.round(c * 255));
              return (
                <li key={name}>
                  <button
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelected(name)}
                    className={cn("grid w-full grid-cols-[90px_1fr_44px] items-center gap-4 rounded-xl px-3 py-2.5 text-left transition", active ? "bg-white/[0.05]" : "hover:bg-white/[0.025]")}
                  >
                    <span className={cn("text-xs uppercase tracking-[0.2em]", active ? "text-cream" : "text-muted")}>{AFFECT_LABEL[name]}</span>
                    <span className="h-px bg-line">
                      <motion.span
                        className="block h-px"
                        style={{ background: `rgb(${cr},${cg},${cb})`, boxShadow: active ? `0 0 12px rgb(${cr},${cg},${cb})` : undefined }}
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.round(value * 100 * 2.2)}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1.8, ease: EASE }}
                      />
                    </span>
                    <span className="text-right font-mono text-[11px] tabular-nums text-cream-dim">{value.toFixed(2)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <AnimatePresence mode="wait">
            <motion.div
              key={selected}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.6 }}
              className="mt-6 border-t border-white/[0.06] pt-6"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: `rgb(${r},${g},${b})` }}>
                Strongest {AFFECT_LABEL[selected].toLowerCase()}
              </p>
              <p className="mt-2 font-serif text-xl italic text-cream">{strongest.title}</p>
              <p className="mt-1 text-xs text-muted">
                {strongest.contributor.name} · {strongest.date}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="relative mt-16">
        <EmotionTerrain peaks={limbic.peaks} label="A landscape of particles. Each peak is a shared memory, its height the emotional weight it carries." className="h-[52svh] w-full" />
        <div className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto flex max-w-7xl justify-between px-6 font-mono text-[10px] uppercase tracking-[0.3em] text-muted-2 sm:px-10">
          <span>1957</span>
          <span>A life, by emotional weight</span>
          <span>2024</span>
        </div>
      </div>
    </section>
  );
};

const ASK = ["What made her laugh?", "What did she say about worry?", "Are you really my mother?"];

/* 05 — Ask. The heart answers before the words do. */
export const Ask = () => {
  const { memorial, memories } = useDemo();
  const beatRef = useRef<HTMLDivElement>(null);
  const [question, setQuestion] = useState<string | null>(null);
  const [reply, setReply] = useState<CompanionReply | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const calm = useCalmMotion();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const affect = useMemo(() => {
    if (!reply || reply.points.length === 0) return null;
    return blendAffects(reply.points.map((p) => memoryAffect(memories.find((m) => m.id === p.source.memoryId)!)));
  }, [reply, memories]);
  const tint: Rgb = affect ? affectColor(affect) : reply ? [0.62, 0.64, 0.7] : GOLD;
  const bpm = affect ? heartRate(affect, 0.9) + 6 : question ? 52 : 46;

  const ask = (q: string) => {
    window.clearTimeout(timer.current);
    setQuestion(q);
    setReply(null);
    timer.current = window.setTimeout(() => setReply(respond(q, memorial, memories)), calm ? 0 : 1400);
  };

  return (
    <section className="relative bg-ink py-32" aria-labelledby="ask-title">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 sm:px-10 lg:grid-cols-2">
        <div ref={beatRef} className="relative aspect-square w-full max-w-[520px] justify-self-center">
          <ParticleHeart vitality={0.92} bpm={bpm} tint={tint} beatTarget={beatRef} label="The particle heart, responding to the emotional weight of the answer" className="absolute inset-0" />
          <div className="absolute inset-x-0 bottom-2 flex justify-center">
            <Vitals bpm={bpm} presence={0.92} />
          </div>
        </div>
        <div>
          <h2 id="ask-title" className="font-serif text-4xl italic text-cream sm:text-5xl">
            Ask.
          </h2>
          <div className="mt-8 flex flex-wrap gap-2">
            {ASK.map((q) => (
              <button
                key={q}
                onClick={() => ask(q)}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm transition",
                  question === q ? "border-gold/60 text-cream" : "border-line text-cream-dim hover:border-gold/40 hover:text-cream",
                )}
              >
                {q}
              </button>
            ))}
          </div>
          <div className="mt-10 min-h-[220px]" aria-live="polite">
            <AnimatePresence mode="wait">
              {question && !reply && (
                <motion.p key="listening" initial={{ opacity: 0 }} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.6, repeat: Infinity }} className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted">
                  feeling through {memories.length} memories…
                </motion.p>
              )}
              {reply && (
                <motion.div key={question} initial={{ opacity: 0, filter: "blur(10px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0 }} transition={{ duration: 1.4, ease: EASE }}>
                  <p className="font-serif text-xl leading-relaxed text-cream sm:text-2xl">{reply.intro}</p>
                  {reply.points.slice(0, 2).map((p) => (
                    <figure key={p.source.memoryId} className="mt-5 border-l border-gold/30 pl-4">
                      <blockquote className="text-sm leading-relaxed text-cream-dim">{p.text}</blockquote>
                      <figcaption className="mt-1 text-[11px] text-muted">
                        {p.source.contributor.name} · “{p.source.title}”
                      </figcaption>
                    </figure>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-2">
            AI memorial demo — responses are simulated using fictional sample memories.
          </p>
        </div>
      </div>
    </section>
  );
};

const VOWS = ["Shared, or sealed. Their choice.", "Nothing leaves this device.", "No voice is ever imitated."];

/* 06 + 07 — Three promises, then the return. */
export const Return = () => {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const clear = useTransform(scrollYProgress, [0.2, 0.8], ["blur(18px)", "blur(0px)"]);
  const lift = useTransform(scrollYProgress, [0.3, 0.9], [0, 1]);

  return (
    <>
      <section className="bg-ink py-32" aria-label="Promises">
        <ul className="mx-auto max-w-3xl space-y-10 px-6 text-center">
          {VOWS.map((vow, i) => (
            <motion.li
              key={vow}
              initial={{ opacity: 0, filter: "blur(8px)" }}
              whileInView={{ opacity: 1, filter: "blur(0px)" }}
              viewport={{ once: true, amount: 0.8 }}
              transition={{ duration: 1.6, delay: i * 0.15 }}
              className="font-serif text-2xl italic text-cream-dim sm:text-3xl"
            >
              {vow}
            </motion.li>
          ))}
        </ul>
      </section>

      <section ref={ref} className="relative h-[100svh] overflow-hidden bg-ink" aria-label="I am here">
        <motion.div style={{ filter: clear }} className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase("/images/reach.jpg")} alt="" className="size-full object-cover object-[50%_45%] opacity-70" />
        </motion.div>
        <div className="beat-glow pointer-events-none absolute left-1/2 top-[56%] size-[40vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,214,150,0.4),transparent_65%)] mix-blend-screen" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#0a0a0a_0%,transparent_30%,transparent_55%,#0a0a0a_100%)]" />
        <motion.div style={{ opacity: lift }} className="absolute inset-x-0 bottom-[12%] flex flex-col items-center px-6 text-center">
          <h2 className="font-serif text-[clamp(3rem,9vw,7.5rem)] italic leading-none text-cream">I am here.</h2>
          <div className="mt-12 flex flex-col items-center gap-4 sm:flex-row">
            <Link href="/begin" className="rounded-full bg-cream px-8 py-3.5 text-sm font-medium text-ink transition hover:bg-white">
              Begin
            </Link>
            <Link href="/app" className="rounded-full border border-white/20 px-8 py-3.5 text-sm text-cream transition hover:border-white/40">
              Enter the demo archive
            </Link>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-white/[0.04] bg-ink px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-2 sm:flex-row sm:justify-between">
          <span>Prototype · fictional demo · stored only in this browser</span>
          <span>{LIMBIC_DISCLOSURE}</span>
        </div>
      </footer>
    </>
  );
};
