"use client";

import { clientPage } from "@/components/dashboard/client-page";
import { animate, motion, useInView } from "framer-motion";
import { ArrowRight, BookHeart, Camera, Link2, Lock, MessageCircle, Mic, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_ICON } from "@/components/conversations/reply-view";
import { EmotionTerrain } from "@/components/living/emotion-terrain";
import { ParticleHeart } from "@/components/living/particle-heart";
import { ParticlePresence } from "@/components/living/particle-presence";
import { useLimbic } from "@/components/living/use-limbic";
import { Plate } from "@/components/shared/plate";
import { ButtonLink, Card } from "@/components/shared/ui";
import { invitationStatus } from "@/lib/invitation-service";
import { selectSharedMemories, useActiveMemorial, useSharedState } from "@/lib/memory-service/store";
import { AFFECT_COLOR, AFFECT_LABEL, AFFECTS, LIMBIC_DISCLOSURE } from "@/lib/limbic/simulator";
import { relativeTime, truncate } from "@/lib/utilities";

const Counter = ({ value }: { value: number }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setDisplay(Math.round(v)) });
    return () => controls.stop();
  }, [inView, value]);
  return <span ref={ref}>{display}</span>;
};

function OverviewPage() {
  const state = useSharedState();
  const memorial = useActiveMemorial();
  const [now] = useState(() => Date.now());
  const memories = useMemo(() => (memorial ? selectSharedMemories(state, memorial.id) : []), [state, memorial]);
  const limbic = useLimbic(memories);
  const beatRef = useRef<HTMLDivElement>(null);
  if (!memorial) return null;

  const invitations = state.invitations.filter((i) => i.memorialId === memorial.id);
  const activeInvites = invitations.filter((i) => ["pending", "opened", "contributed"].includes(invitationStatus(i, now)));
  const recordings = state.recordings.filter((r) => r.memorialId === memorial.id);
  const contributors = new Set(memories.map((m) => m.contributor.name));
  const conversations = state.conversations.filter((c) => c.memorialId === memorial.id).slice(0, 3);
  const recent = [...memories].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 4);
  const consent = state.consentLog.filter((c) => c.memorialId === memorial.id).slice(0, 4);

  const stats = [
    { label: "Memories", value: memories.length, icon: BookHeart, href: "/app/memories" },
    { label: "Photos & videos", value: memories.filter((m) => m.category === "photograph" || m.category === "video").length, icon: Camera, href: "/app/memories" },
    { label: "Voice recordings", value: recordings.length, icon: Mic, href: "/app/voice" },
    { label: "Contributors", value: contributors.size, icon: Users, href: "/app/people" },
  ];

  return (
    <div className="space-y-8">
      {/* Profile */}
      <section ref={beatRef} className="relative overflow-hidden rounded-3xl border border-line-soft bg-black">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(circle at 75% 50%, rgba(${limbic.color.map((c) => Math.round(c * 255)).join(",")},0.14), transparent 50%)`, opacity: "calc(0.25 + var(--beat, 0) * 0.75)" }}
          aria-hidden
        />
        <div className="relative grid md:grid-cols-[1fr_1fr] md:items-center">
          <div className="relative order-first h-72 md:order-last md:h-[420px]">
            {memorial.portrait ? (
              <ParticlePresence
                key={memorial.id}
                src={memorial.portrait}
                vitality={Math.max(0.25, limbic.vitality)}
                bpm={limbic.bpm}
                tint={limbic.color}
                selectivity={0.25}
                height={3.4}
                beatTarget={beatRef}
                label={`${memorial.name}'s photograph, woven from particles. It becomes clearer as more memories are shared.`}
                className="absolute inset-0"
              />
            ) : (
              <ParticleHeart
                key={memorial.id}
                vitality={Math.max(0.12, limbic.vitality)}
                bpm={limbic.bpm}
                tint={limbic.color}
                beatTarget={beatRef}
                label={`A particle heart for ${memorial.name}. It gathers and beats more strongly as more memories are shared.`}
                className="absolute inset-0"
              />
            )}
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-4 font-mono text-[9px] uppercase tracking-[0.25em] text-muted">
              <span>
                <span className="tabular-nums text-cream-dim">{limbic.bpm || "—"}</span> bpm
              </span>
              <span>
                presence <span className="tabular-nums text-cream-dim">{Math.round(limbic.vitality * 100)}%</span>
              </span>
            </div>
          </div>
          <div className="p-6 sm:p-10">
            <p className="text-[11px] uppercase tracking-[0.28em] text-gold">
              {memorial.kind === "legacy" ? "Legacy archive" : "In memory of"}
            </p>
            <h1 className="mt-2 font-serif text-4xl text-cream sm:text-5xl">{memorial.name}</h1>
            <p className="mt-2 text-sm text-muted">
              {memorial.kind === "legacy" || !memorial.died ? `Born ${memorial.born}` : `${memorial.born} – ${memorial.died}`} · {memorial.birthplace}
            </p>
            <p className="mt-5 max-w-xl font-serif text-lg italic leading-relaxed text-cream-dim">{memorial.intro}</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <ButtonLink href="/app/conversations" variant="primary">
                <MessageCircle className="size-4" /> Talk with the companion
              </ButtonLink>
              <ButtonLink href="/app/people?invite=1">
                <Link2 className="size-4" /> Invite someone
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* Limbic System Simulator */}
      <section className="overflow-hidden rounded-3xl border border-line-soft bg-black" aria-labelledby="limbic-title">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p id="limbic-title" className="font-mono text-[10px] uppercase tracking-[0.3em] text-gold">
              Limbic System Simulator
            </p>
            <ul className="mt-5 space-y-2.5">
              {AFFECTS.map((name) => {
                const [r, g, b] = AFFECT_COLOR[name].map((c) => Math.round(c * 255));
                return (
                  <li key={name} className="grid grid-cols-[72px_1fr_36px] items-center gap-3">
                    <span className="text-[11px] uppercase tracking-[0.15em] text-muted">{AFFECT_LABEL[name]}</span>
                    <span className="h-px bg-line">
                      <motion.span
                        className="block h-px"
                        style={{ background: `rgb(${r},${g},${b})` }}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, Math.round(limbic.signature[name] * 220))}%` }}
                        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </span>
                    <span className="text-right font-mono text-[10px] tabular-nums text-cream-dim">{limbic.signature[name].toFixed(2)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-5 font-mono text-[9px] uppercase leading-relaxed tracking-[0.15em] text-muted-2">{LIMBIC_DISCLOSURE}</p>
          </div>
          <div>
            {memories.length > 0 ? (
              <EmotionTerrain peaks={limbic.peaks} label="Each peak is a shared memory; its height is the emotional weight it carries." className="h-56 w-full" />
            ) : (
              <div className="flex h-56 items-center justify-center text-center font-serif text-lg italic text-muted">Still. Add a memory, and it begins.</div>
            )}
            <p className="mt-2 text-xs text-muted">A life, by emotional weight. Gaps are where nobody has shared a memory yet.</p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Archive at a glance">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07 }}>
              <Link href={s.href} className="group block rounded-2xl border border-line-soft bg-ink-2 p-5 transition hover:border-line">
                <Icon className="size-4 text-gold" aria-hidden />
                <p className="mt-4 font-serif text-4xl text-cream">
                  <Counter value={s.value} />
                </p>
                <p className="mt-1 flex items-center justify-between text-xs text-muted">
                  {s.label}
                  <ArrowRight className="size-3 opacity-0 transition group-hover:opacity-100" />
                </p>
              </Link>
            </motion.div>
          );
        })}
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        {/* Recent memories */}
        <section>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-serif text-xl text-cream">Recently added</h2>
            <Link href="/app/memories" className="text-xs text-muted hover:text-gold">
              Open library
            </Link>
          </div>
          <ul className="space-y-2">
            {recent.map((m) => {
              const Icon = CATEGORY_ICON[m.category];
              return (
                <li key={m.id}>
                  <Link href="/app/memories" className="flex items-center gap-4 rounded-2xl border border-line-soft bg-ink-2 p-3 transition hover:border-line">
                    <Plate seed={m.plateSeed} className="size-14 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-cream">{m.title}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {m.contributor.name} · {m.date}
                      </p>
                    </div>
                    <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>

        </section>

        <div className="space-y-8">
          {/* Conversations */}
          <section>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-serif text-xl text-cream">Conversations</h2>
              <Link href="/app/conversations" className="text-xs text-muted hover:text-gold">
                Open
              </Link>
            </div>
            {conversations.length === 0 ? (
              <Card className="p-5 text-sm text-muted">No conversations yet.</Card>
            ) : (
              <ul className="space-y-2">
                {conversations.map((c) => {
                  const last = [...c.messages].reverse().find((m) => m.role === "user");
                  return (
                    <li key={c.id}>
                      <Link href={`/app/conversations?c=${c.id}`} className="block rounded-2xl border border-line-soft bg-ink-2 p-4 transition hover:border-line">
                        <p className="truncate text-sm text-cream">{c.title}</p>
                        <p className="mt-1 truncate text-xs text-muted">
                          {last ? truncate(last.text, 60) : "Empty"} · {relativeTime(c.updatedAt, now)}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Privacy overview */}
          <section>
            <h2 className="mb-4 font-serif text-xl text-cream">Privacy overview</h2>
            <Card className="divide-y divide-line-soft">
              <div className="flex items-center gap-3 p-4">
                <ShieldCheck className="size-4 text-gold" />
                <p className="flex-1 text-sm text-cream-dim">Shared memories the companion may use</p>
                <span className="text-sm text-cream">{memories.length}</span>
              </div>
              <div className="flex items-center gap-3 p-4">
                <Link2 className="size-4 text-gold" />
                <p className="flex-1 text-sm text-cream-dim">Active invitation links</p>
                <span className="text-sm text-cream">{activeInvites.length}</span>
              </div>
              <div className="flex items-start gap-3 p-4">
                <Lock className="mt-0.5 size-4 text-sealed" />
                <p className="flex-1 text-sm leading-relaxed text-muted">
                  Private capsules are sealed. You can&apos;t see them — not even whether any exist. That&apos;s by design.
                </p>
              </div>
              <Link href="/app/privacy" className="block p-4 text-xs text-gold hover:underline">
                Review privacy & access →
              </Link>
            </Card>
          </section>

          <section>
            <h2 className="mb-4 font-serif text-xl text-cream">Consent history</h2>
            <ol className="relative space-y-4 border-l border-line pl-5">
              {consent.map((c) => (
                <li key={c.id} className="relative">
                  <span className="absolute -left-[23.5px] top-1.5 size-2 rounded-full border border-gold bg-ink" aria-hidden />
                  <p className="text-sm text-cream">{c.action}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    {c.detail} · {relativeTime(c.at, now)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}

export default clientPage(OverviewPage);
