"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ImagePlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { clientPage } from "@/components/dashboard/client-page";
import { ParticleHeart } from "@/components/living/particle-heart";
import { ParticlePresence } from "@/components/living/particle-presence";
import type { Rgb } from "@/components/living/stage";
import { useCalmMotion } from "@/components/shared/providers";
import { Logo } from "@/components/shared/ui";
import { generateToken } from "@/lib/invitation-service";
import {
  AFFECT_COLOR,
  AFFECT_LABEL,
  AFFECTS,
  affectColor,
  heartRate,
  LIMBIC_DISCLOSURE,
  readAffect,
} from "@/lib/limbic/simulator";
import { invitationActions, memorialActions } from "@/lib/memory-service/store";
import { cn } from "@/lib/utilities";
import type { MemorialKind } from "@/types";

const EASE = [0.22, 1, 0.36, 1] as const;
const ASH: Rgb = [0.62, 0.6, 0.57];

const PRONOUNS = {
  she: { subject: "she", object: "her", possessive: "her" },
  he: { subject: "he", object: "him", possessive: "his" },
  they: { subject: "they", object: "them", possessive: "their" },
};
type PronounKey = keyof typeof PRONOUNS;

const RELATIONS: { id: string; label: string; pronoun: PronounKey }[] = [
  { id: "mother", label: "mother", pronoun: "she" },
  { id: "father", label: "father", pronoun: "he" },
  { id: "grandmother", label: "grandmother", pronoun: "she" },
  { id: "grandfather", label: "grandfather", pronoun: "he" },
  { id: "partner", label: "partner", pronoun: "they" },
  { id: "sister", label: "sister", pronoun: "she" },
  { id: "brother", label: "brother", pronoun: "he" },
  { id: "child", label: "child", pronoun: "they" },
  { id: "friend", label: "friend", pronoun: "they" },
];

const INVERSE: Record<string, string> = {
  mother: "child", father: "child", grandmother: "grandchild", grandfather: "grandchild",
  partner: "partner", sister: "sibling", brother: "sibling", child: "parent", friend: "friend",
};

/** How alive the presence feels at each step. Never quite 1 until the final breath. */
const VITALITY = [0.05, 0.2, 0.34, 0.5, 0.66, 0.8, 0.9];
const STEP_COUNT = VITALITY.length;

/** Downscale a chosen photo in the browser. The result stays on this device. */
const toPortrait = async (file: File) => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 360 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
};

const Question = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => (
  <div>
    <h1 className="font-serif text-[clamp(2rem,4.6vw,3.4rem)] italic leading-[1.05] text-cream">{children}</h1>
    {sub && <p className="mt-3 text-sm text-muted">{sub}</p>}
  </div>
);

const Line = ({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input
    {...props}
    className={cn(
      "w-full border-0 border-b border-white/15 bg-transparent px-0 py-3 font-serif text-2xl text-cream placeholder:text-muted-2 focus:border-gold/70 focus:outline-none focus:ring-0 focus-visible:outline-none",
      className,
    )}
  />
);

function BeginPage() {
  const router = useRouter();
  const calm = useCalmMotion();
  const beatRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<"gathering" | "breathing" | "alive">("gathering");

  const [kind, setKind] = useState<MemorialKind>("remembrance");
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("mother");
  const [pronoun, setPronoun] = useState<PronounKey>("she");
  const [born, setBorn] = useState("");
  const [died, setDied] = useState("");
  const [place, setPlace] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [wordDraft, setWordDraft] = useState("");
  const [memory, setMemory] = useState({ title: "", text: "", year: "" });
  const [portrait, setPortrait] = useState<string | null>(null);
  const [people, setPeople] = useState<string[]>([]);
  const [personDraft, setPersonDraft] = useState("");
  const [owner, setOwner] = useState("");
  const [rights, setRights] = useState(false);
  const [companion, setCompanion] = useState(true);
  const [hold, setHold] = useState(0);
  const holdTimer = useRef<number | undefined>(undefined);
  const createdId = useRef<string | null>(null);

  const shortName = name.trim().split(/\s+/)[0] ?? "";
  const them = kind === "legacy" ? "you" : PRONOUNS[pronoun].object;
  const their = kind === "legacy" ? "your" : PRONOUNS[pronoun].possessive;

  const affect = useMemo(() => readAffect(`${memory.title}. ${memory.text}`, words), [memory.title, memory.text, words]);
  const vitality = phase === "gathering" ? (step === 0 && !name.trim() ? 0.02 : VITALITY[step]) : 1;
  const tint: Rgb = affect.intensity > 0 ? affectColor(affect) : step === 0 && !name.trim() ? ASH : [0.94, 0.74, 0.46];
  const bpm = phase === "alive" ? 64 : phase === "breathing" ? 58 + hold * 14 : vitality < 0.04 ? 0 : heartRate(affect, vitality);

  useEffect(() => () => window.clearInterval(holdTimer.current), []);

  // Each question takes focus once it has faded in.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const t = window.setTimeout(() => formRef.current?.querySelector<HTMLElement>("input:not([type=checkbox]):not([type=file]), textarea")?.focus(), 1000);
    return () => window.clearTimeout(t);
  }, [step]);

  const validate = () => {
    if (step === 0 && name.trim().length < 2) return kind === "legacy" ? "Your name, please." : "Their name, please.";
    if (step === 1) {
      if (!/^\d{4}$/.test(born.trim())) return "The year they were born — four digits.";
      if (died && !/^\d{4}$/.test(died.trim())) return "A four-digit year, or leave it empty.";
    }
    if (step === 3) {
      if (memory.text.trim().length < 12) return "Even a single sentence is enough.";
      if (memory.year && !/^\d{4}$/.test(memory.year.trim())) return "A four-digit year, or leave it empty.";
    }
    if (step === 6) {
      if (owner.trim().length < 2 && kind === "remembrance") return "Your name, as the keeper of this archive.";
      if (!rights) return "Please confirm you have the right to share these memories.";
    }
    return "";
  };

  const next = (event?: FormEvent) => {
    event?.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;
    if (step < STEP_COUNT - 1) setStep(step + 1);
    else setPhase("breathing");
  };

  const back = () => {
    setError("");
    if (phase === "breathing") setPhase("gathering");
    else setStep((s) => Math.max(0, s - 1));
  };

  const addWord = () => {
    const w = wordDraft.trim().toLowerCase();
    if (w && !words.includes(w) && words.length < 5) setWords([...words, w]);
    setWordDraft("");
  };

  const addPerson = () => {
    const p = personDraft.trim();
    if (p.length >= 2 && !people.includes(p)) setPeople([...people, p]);
    setPersonDraft("");
  };

  const create = () => {
    if (createdId.current) return;
    const bornYear = Number(born);
    const lastYear = died ? Number(died) : new Date().getFullYear();
    const year = memory.year ? Number(memory.year) : Math.min(lastYear, bornYear + 30);
    const age = year - bornYear;
    const pr = kind === "legacy" ? PRONOUNS.they : PRONOUNS[pronoun];
    const keeper = kind === "legacy" ? name.trim() : owner.trim();
    const firstSentence = memory.text.trim().split(/[.!?]/)[0];
    const title = memory.title.trim() || (firstSentence.length <= 52 ? firstSentence : `${firstSentence.slice(0, 52).replace(/\s+\S*$/, "")}…`);
    const id = memorialActions.create(
      {
        kind,
        name: name.trim(),
        shortName,
        relationToOwner: kind === "legacy" ? "myself" : relation,
        pronouns: pr,
        born: born.trim(),
        died: kind === "remembrance" ? died.trim() || undefined : undefined,
        birthplace: place.trim() || "Place not added",
        intro: words.length ? words.join(" · ") : `Remembered by ${keeper}.`,
        ownerName: keeper,
        plateSeed: Math.floor(Math.random() * 80) + 5,
        companionEnabled: companion,
        portrait: portrait ?? undefined,
        traits: words,
      },
      [
        {
          title,
          description: memory.text.trim(),
          category: "story",
          date: String(year),
          year,
          era: age < 13 ? "childhood" : age < 25 ? "youth" : age < 55 ? "adulthood" : "later",
          tags: words,
          contributorName: keeper,
          contributorRelation: kind === "legacy" ? "in their own words" : `${pr.possessive} ${INVERSE[relation] ?? ""}`.trim(),
        },
      ],
    );
    people.forEach((p) =>
      invitationActions.create({
        memorialId: id,
        token: generateToken(),
        recipientName: p,
        recipientNote: "",
        expiresInDays: 30,
        allowedTypes: ["written", "story", "photograph"],
      }),
    );
    createdId.current = id;
  };

  const breathe = () => {
    create();
    setHold(1);
    setPhase("alive");
  };

  const startHold = () => {
    if (calm) return breathe();
    window.clearInterval(holdTimer.current);
    const started = performance.now();
    holdTimer.current = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - started) / 2200);
      setHold(p);
      if (p >= 1) {
        window.clearInterval(holdTimer.current);
        breathe();
      }
    }, 30);
  };
  const endHold = () => {
    if (phase !== "breathing") return;
    window.clearInterval(holdTimer.current);
    setHold(0);
  };

  const steps: ReactNode[] = [
    <div key="name" className="space-y-8">
      <Question>{kind === "legacy" ? "Whose story are you keeping?" : "Who do you miss?"}</Question>
      <Line autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === "legacy" ? "Your name" : "Their name"} aria-label="Name" />
      {kind === "remembrance" && (
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
          <span>They were my</span>
          <select
            value={relation}
            onChange={(e) => {
              setRelation(e.target.value);
              setPronoun(RELATIONS.find((r) => r.id === e.target.value)?.pronoun ?? "they");
            }}
            className="rounded-full border border-white/15 bg-transparent px-3 py-1.5 text-cream focus:border-gold/60 focus:outline-none"
            aria-label="Relation"
          >
            {RELATIONS.map((r) => (
              <option key={r.id} value={r.id} className="bg-ink">
                {r.label}
              </option>
            ))}
          </select>
          <div role="radiogroup" aria-label="Pronouns" className="flex rounded-full border border-white/10 p-0.5">
            {(Object.keys(PRONOUNS) as PronounKey[]).map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={pronoun === p}
                onClick={() => setPronoun(p)}
                className={cn("rounded-full px-3 py-1 text-xs transition", pronoun === p ? "bg-white/10 text-cream" : "text-muted hover:text-cream")}
              >
                {p}/{PRONOUNS[p].object}
              </button>
            ))}
          </div>
        </div>
      )}
      <button type="button" onClick={() => setKind(kind === "legacy" ? "remembrance" : "legacy")} className="text-xs text-muted-2 underline-offset-4 hover:text-cream-dim hover:underline">
        {kind === "legacy" ? "Remember someone else instead" : "Or begin your own story, for the people you'll leave"}
      </button>
    </div>,

    <div key="time" className="space-y-8">
      <Question>{kind === "legacy" ? "When were you born?" : pronoun === "they" ? "When were they here?" : `When was ${PRONOUNS[pronoun].subject} here?`}</Question>
      <div className="grid grid-cols-2 gap-6">
        <Line autoFocus inputMode="numeric" maxLength={4} value={born} onChange={(e) => setBorn(e.target.value)} placeholder="Born" aria-label="Year born" />
        {kind === "remembrance" && <Line inputMode="numeric" maxLength={4} value={died} onChange={(e) => setDied(e.target.value)} placeholder="Until" aria-label="Year died (optional)" />}
      </div>
      <Line value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Where it began (optional)" aria-label="Birthplace (optional)" className="text-lg" />
    </div>,

    <div key="words" className="space-y-8">
      <Question sub="Up to five. Press Enter after each.">A few words for {them}.</Question>
      <Line
        autoFocus
        value={wordDraft}
        onChange={(e) => setWordDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && wordDraft.trim()) {
            e.preventDefault();
            addWord();
          }
        }}
        placeholder={words.length >= 5 ? "That's enough to begin" : "kind, stubborn, funny…"}
        disabled={words.length >= 5}
        aria-label="A word that describes them"
      />
      <div className="flex min-h-9 flex-wrap gap-2">
        <AnimatePresence>
          {words.map((w) => (
            <motion.button
              key={w}
              type="button"
              layout
              initial={{ opacity: 0, scale: 0.8, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => setWords(words.filter((x) => x !== w))}
              className="group flex items-center gap-1.5 rounded-full border border-gold/30 px-3.5 py-1.5 font-serif italic text-cream"
              aria-label={`Remove ${w}`}
            >
              {w}
              <X className="size-3 text-muted transition group-hover:text-cream" />
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </div>,

    <div key="memory" className="space-y-6">
      <Question sub="Watch the heart. It listens to how it feels, not just what it says.">Tell me one memory.</Question>
      <Line autoFocus value={memory.title} onChange={(e) => setMemory({ ...memory, title: e.target.value })} placeholder="A name for it (optional)" aria-label="Memory title (optional)" className="text-lg" />
      <textarea
        value={memory.text}
        onChange={(e) => setMemory({ ...memory, text: e.target.value })}
        rows={4}
        placeholder={`${kind === "legacy" ? "Something you want them to know" : `Something only you remember about ${them}`}…`}
        aria-label="The memory"
        className="w-full resize-none border-0 border-b border-white/15 bg-transparent px-0 py-3 font-serif text-xl leading-relaxed text-cream placeholder:text-muted-2 focus:border-gold/70 focus:outline-none focus:ring-0 focus-visible:outline-none"
      />
      <div className="flex items-center gap-6">
        <Line inputMode="numeric" maxLength={4} value={memory.year} onChange={(e) => setMemory({ ...memory, year: e.target.value })} placeholder="Year (optional)" aria-label="Year (optional)" className="w-40 text-base" />
        <AffectMeter affect={affect} />
      </div>
    </div>,

    <div key="photo" className="space-y-8">
      <Question sub="Optional. It stays on this device — never uploaded.">A photograph of {them}?</Question>
      {portrait ? (
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={portrait} alt="" className="size-20 rounded-2xl object-cover opacity-80" />
          <button type="button" onClick={() => setPortrait(null)} className="text-sm text-muted hover:text-cream">
            Choose another
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-4 rounded-3xl border border-dashed border-white/15 px-6 py-8 text-cream-dim transition hover:border-gold/50 hover:text-cream">
          <ImagePlus className="size-6 text-gold" />
          <span className="font-serif text-xl italic">Choose a photograph</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                setPortrait(await toPortrait(file));
                setError("");
              } catch {
                setError("That image couldn't be opened. Try another.");
              }
            }}
          />
        </label>
      )}
      <p className="text-xs text-muted-2">Only add photographs you have the right to use.</p>
    </div>,

    <div key="people" className="space-y-8">
      <Question sub="Each gets a private link. They choose what to share and what to keep sealed.">Who else remembers {them}?</Question>
      <div className="flex gap-3">
        <Line
          autoFocus
          value={personDraft}
          onChange={(e) => setPersonDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && personDraft.trim()) {
              e.preventDefault();
              addPerson();
            }
          }}
          placeholder="A name — then Enter"
          aria-label="Someone who remembers them"
        />
      </div>
      <ul className="space-y-2">
        {people.map((p) => (
          <li key={p} className="flex items-center justify-between rounded-2xl border border-white/[0.06] px-4 py-2.5 text-sm text-cream-dim">
            {p}
            <button type="button" onClick={() => setPeople(people.filter((x) => x !== p))} aria-label={`Remove ${p}`} className="text-muted hover:text-cream">
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>,

    <div key="consent" className="space-y-7">
      <Question>Before {kind === "legacy" ? "it begins" : `${their} heart beats`}.</Question>
      {kind === "remembrance" && <Line autoFocus value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Your name" aria-label="Your name" className="text-xl" />}
      <label className="flex items-start gap-3 text-sm leading-relaxed text-cream-dim">
        <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-1 size-4 accent-[#c9a063]" />
        I have the right to share these memories and photographs.
      </label>
      <label className="flex items-start gap-3 text-sm leading-relaxed text-cream-dim">
        <input type="checkbox" checked={companion} onChange={(e) => setCompanion(e.target.checked)} className="mt-1 size-4 accent-[#c9a063]" />
        Let the AI companion revisit shared memories with me. It will always say it is an AI, never {kind === "legacy" ? "you" : them}.
      </label>
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-2">{LIMBIC_DISCLOSURE}</p>
    </div>,
  ];

  return (
    <div className="fixed inset-0 overflow-hidden bg-ink">
      <div ref={beatRef} className="absolute inset-0">
        {portrait && (
          <div className="absolute inset-0 opacity-70">
            <ParticlePresence
              src={portrait}
              vitality={Math.max(0.15, vitality - 0.05)}
              bpm={bpm}
              tint={tint}
              selectivity={0.25}
              height={3.4}
              heart={[0.5, 0.75]}
              label={`${name || "Their"} photograph, woven from particles`}
              className="absolute inset-0"
            />
          </div>
        )}
        <ParticleHeart
          vitality={vitality}
          bpm={bpm}
          tint={tint}
          rings
          beatTarget={beatRef}
          label="A heart made of particles. It begins still and grey, and beats more strongly as each memory is gathered."
          className={cn("absolute inset-0 transition-all duration-[2000ms]", portrait && "opacity-60", !portrait && phase === "gathering" && "lg:left-[38%]")}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at ${portrait || phase !== "gathering" ? "50%" : "69%"} 50%, rgba(${tint.map((c) => Math.round(c * 255)).join(",")},0.16), transparent 45%)`,
            opacity: "calc(0.15 + var(--beat, 0) * 0.85)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,#0a0a0a_100%)]" />
      </div>

      <header className="absolute inset-x-0 top-0 z-10 flex h-16 items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="Back to I AM HERE">
          <Logo />
        </Link>
        <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.25em] text-muted">
          <span className="relative flex size-2">
            <span className="absolute inset-0 rounded-full" style={{ background: `rgb(${tint.map((c) => Math.round(c * 255)).join(",")})`, transform: "scale(calc(1 + var(--beat, 0) * 1.6))" }} />
          </span>
          <span className="tabular-nums text-cream-dim">{bpm || "—"}</span> bpm
        </div>
      </header>

      <AnimatePresence mode="wait">
        {phase === "gathering" && (
          <motion.form
            key={`step-${step}`}
            ref={formRef}
            onSubmit={next}
            initial={{ opacity: 0, y: 24, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -16, filter: "blur(10px)" }}
            transition={{ duration: 0.9, ease: EASE }}
            className="absolute inset-x-0 bottom-0 z-10 max-h-[64svh] overflow-y-auto bg-gradient-to-t from-ink via-ink/90 to-transparent px-6 pb-10 pt-16 sm:px-12 lg:inset-y-0 lg:right-auto lg:flex lg:max-h-none lg:w-[46%] lg:flex-col lg:justify-center lg:bg-none lg:pb-0 lg:pt-0"
            noValidate
          >
            <div className="max-w-lg">
              {steps[step]}
              <div className="mt-10 flex items-center gap-5">
                <button type="submit" className="rounded-full bg-cream px-7 py-3 text-sm font-medium text-ink transition hover:bg-white">
                  {step === STEP_COUNT - 1 ? "Continue" : step === 4 && !portrait ? "Skip" : step === 5 && people.length === 0 ? "Not now" : "Continue"}
                </button>
                {step > 0 && (
                  <button type="button" onClick={back} className="flex items-center gap-1.5 text-sm text-muted hover:text-cream">
                    <ArrowLeft className="size-4" /> Back
                  </button>
                )}
              </div>
              <p role="alert" className="mt-4 min-h-5 text-sm text-danger">
                {error}
              </p>
              <div className="mt-6 flex gap-1.5" aria-label={`Step ${step + 1} of ${STEP_COUNT}`}>
                {VITALITY.map((_, i) => (
                  <span key={i} className={cn("h-px w-6 transition-colors duration-700", i <= step ? "bg-gold" : "bg-white/10")} />
                ))}
              </div>
            </div>
          </motion.form>
        )}

        {phase === "breathing" && (
          <motion.div
            key="breathing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 1.2 } }}
            className="absolute inset-x-0 bottom-[10%] z-10 flex flex-col items-center gap-6 px-6 text-center"
          >
            <p className="font-serif text-2xl italic text-cream-dim sm:text-3xl">Hold, and breathe.</p>
            <button
              onPointerDown={startHold}
              onPointerUp={endHold}
              onPointerLeave={endHold}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                breathe();
              }}
              aria-label={`Bring ${shortName}'s memory to life`}
              className="relative flex size-24 items-center justify-center rounded-full border border-white/15 text-[10px] uppercase tracking-[0.3em] text-cream-dim select-none"
            >
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden>
                <circle cx="50" cy="50" r="48" fill="none" stroke="#c9a063" strokeWidth="1.5" strokeDasharray={`${hold * 301.6} 301.6`} />
              </svg>
              Hold
            </button>
            <button onClick={back} className="text-xs text-muted hover:text-cream">
              Back
            </button>
          </motion.div>
        )}

        {phase === "alive" && (
          <motion.div key="alive" className="absolute inset-0 z-10 flex flex-col items-center justify-end bg-[linear-gradient(180deg,transparent_45%,rgba(10,10,10,0.85)_80%)] px-6 pb-[12svh] text-center">
            <motion.h1
              initial={{ opacity: 0, filter: "blur(20px)", letterSpacing: "0.12em" }}
              animate={{ opacity: 1, filter: "blur(0px)", letterSpacing: "0em" }}
              transition={{ duration: 3.2, delay: 0.8, ease: EASE }}
              className="font-serif text-[clamp(3rem,9vw,7rem)] italic leading-none text-cream"
            >
              {shortName}.
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.4, duration: 2 }} className="mt-6 text-[10px] uppercase tracking-[0.55em] text-muted">
              I am here
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 5, duration: 1.4 }} className="mt-12 flex flex-col items-center gap-3">
              <button onClick={() => router.push("/app")} className="rounded-full bg-cream px-8 py-3.5 text-sm font-medium text-ink transition hover:bg-white">
                Enter {kind === "legacy" ? "your" : their} archive
              </button>
              <p className="max-w-xs text-[11px] leading-relaxed text-muted-2">
                {people.length > 0 ? `${people.length} private ${people.length === 1 ? "invitation is" : "invitations are"} waiting in People. ` : ""}
                Every memory added makes {kind === "legacy" ? "it" : them} more present.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="pointer-events-none absolute bottom-4 right-5 z-10 hidden font-mono text-[9px] uppercase tracking-[0.25em] text-muted-2 sm:block">
        Nothing leaves this device
      </p>
    </div>
  );
}

const AffectMeter = ({ affect }: { affect: ReturnType<typeof readAffect> }) => (
  <div className="flex flex-1 items-end gap-3" aria-label="Limbic reading of this memory">
    {AFFECTS.map((name) => {
      const [r, g, b] = AFFECT_COLOR[name].map((c) => Math.round(c * 255));
      const value = affect[name] * affect.intensity;
      return (
        <div key={name} className="flex flex-col items-center gap-1.5">
          <div className="relative h-10 w-px bg-white/10">
            <motion.div className="absolute bottom-0 w-px" style={{ background: `rgb(${r},${g},${b})`, boxShadow: `0 0 8px rgb(${r},${g},${b})` }} animate={{ height: `${Math.min(100, Math.round(value * 170))}%` }} transition={{ duration: 0.8 }} />
          </div>
          <span className="font-mono text-[8px] uppercase tracking-wider text-muted-2">{AFFECT_LABEL[name].slice(0, 3)}</span>
        </div>
      );
    })}
  </div>
);

export default clientPage(BeginPage);
