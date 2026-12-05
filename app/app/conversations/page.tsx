"use client";

import { clientPage } from "@/components/dashboard/client-page";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Eraser, Info, MessageCirclePlus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ReplyView, TypingIndicator } from "@/components/conversations/reply-view";
import { useToast } from "@/components/shared/toast";
import { ParticleHeart } from "@/components/living/particle-heart";
import type { Rgb } from "@/components/living/stage";
import { Button } from "@/components/shared/ui";
import { respond, suggestedQuestionsFor } from "@/lib/companion/engine";
import { AFFECT_LABEL, affectColor, blendAffects, dominantAffect, heartRate, LIMBIC_DISCLOSURE, memoryAffect } from "@/lib/limbic/simulator";
import {
  conversationActions,
  selectSharedMemories,
  sharedStore,
  useActiveMemorial,
  useSharedState,
} from "@/lib/memory-service/store";
import { cn, createId, formatTime, relativeTime } from "@/lib/utilities";

function ConversationsPage() {
  const state = useSharedState();
  const memorial = useActiveMemorial();
  const toast = useToast();
  const conversations = useMemo(
    () => (memorial ? state.conversations.filter((c) => c.memorialId === memorial.id) : []),
    [state.conversations, memorial],
  );
  const [activeId, setActiveId] = useState<string | null>(
    () => new URLSearchParams(window.location.search).get("c") ?? null,
  );
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [now] = useState(() => Date.now());
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const active = conversations.find((c) => c.id === activeId) ?? conversations[0];
  const beatRef = useRef<HTMLDivElement>(null);

  // The limbic response: the emotional weight of the memories behind the latest answer.
  const limbic = useMemo(() => {
    const last = [...(active?.messages ?? [])].reverse().find((m) => m.role === "companion");
    const memories = memorial ? selectSharedMemories(state, memorial.id) : [];
    const sources = last && last.role === "companion" ? last.reply.points.map((p) => memories.find((m) => m.id === p.source.memoryId)).filter((m) => !!m) : [];
    const affect = blendAffects(sources.map(memoryAffect));
    return { affect, hasSources: sources.length > 0 };
  }, [active, memorial, state]);
  const tint: Rgb = limbic.hasSources ? affectColor(limbic.affect) : [0.66, 0.66, 0.7];
  const bpm = thinking ? 66 : limbic.hasSources ? heartRate(limbic.affect, 0.85) : 48;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [active?.messages.length, thinking]);

  if (!memorial) return null;
  if (memorial.companionEnabled === false) {
    return (
      <div className="mx-auto max-w-lg py-24 text-center">
        <p className="font-serif text-3xl text-cream">The companion is switched off.</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          You chose not to enable the memory companion for {memorial.name}. Your memories are still in the library. You can
          turn the companion on in Settings.
        </p>
        <Link href="/app/settings" className="mt-8 inline-flex h-10 items-center rounded-full border border-line px-4 text-sm text-cream-dim hover:text-cream">
          Open settings
        </Link>
      </div>
    );
  }
  const suggestions = suggestedQuestionsFor(memorial);

  const ask = (text: string) => {
    const question = text.trim();
    if (!question || thinking) return;
    let conversationId = active?.id;
    if (!conversationId) {
      conversationId = conversationActions.create(memorial.id);
      setActiveId(conversationId);
    }
    conversationActions.append(conversationId, { id: createId("u"), role: "user", text: question, at: new Date().toISOString() });
    setDraft("");
    setThinking(true);
    const delay = 900 + Math.min(900, question.length * 12);
    const targetId = conversationId;
    window.setTimeout(() => {
      // Read the freshest shared archive at answer time. Only shared memories are passed in.
      const fresh = sharedStore.getSnapshot();
      const reply = respond(question, memorial, selectSharedMemories(fresh, memorial.id));
      const messageId = createId("c");
      conversationActions.append(targetId, { id: messageId, role: "companion", reply, at: new Date().toISOString() });
      setThinking(false);
    }, delay);
  };

  const startNew = () => {
    const id = conversationActions.create(memorial.id);
    setActiveId(id);
    inputRef.current?.focus();
  };

  return (
    <div className="grid gap-6 lg:h-[calc(100dvh-5rem)] lg:grid-cols-[260px_1fr]">
      {/* History */}
      <aside className="flex flex-col lg:min-h-0" aria-label="Conversation history">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="font-serif text-2xl text-cream">Conversations</h1>
          <Button size="sm" onClick={startNew} aria-label="Start a new conversation">
            <MessageCirclePlus className="size-3.5" /> New
          </Button>
        </div>
        <ul className="scrollbar-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 lg:flex-1 lg:flex-col lg:gap-1 lg:overflow-y-auto lg:overflow-x-visible">
          {conversations.map((c) => (
            <li key={c.id} className="shrink-0 lg:shrink">
              <button
                onClick={() => setActiveId(c.id)}
                className={cn(
                  "w-56 rounded-xl border px-3.5 py-3 text-left transition lg:w-full",
                  active?.id === c.id ? "border-line bg-ink-3" : "border-transparent hover:bg-white/[0.03]",
                )}
                aria-current={active?.id === c.id}
              >
                <p className="truncate text-sm text-cream">{c.title}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {c.messages.length} messages · {relativeTime(c.updatedAt, now)}
                </p>
              </button>
            </li>
          ))}
        </ul>
        <div ref={beatRef} className="relative mt-4 hidden overflow-hidden rounded-2xl border border-line-soft bg-black/40 lg:block">
          <ParticleHeart vitality={0.85} bpm={bpm} tint={tint} beatTarget={beatRef} label="Limbic response: a particle heart that reacts to the emotional weight of the latest answer" className="relative aspect-square w-full" />
          <div className="absolute inset-x-0 bottom-0 p-3 font-mono text-[9px] uppercase tracking-[0.2em] text-muted">
            <p className="flex justify-between">
              <span>Limbic response</span>
              <span className="tabular-nums text-cream-dim">{bpm} bpm</span>
            </p>
            <p className="mt-1 text-cream-dim">{thinking ? "Feeling through memories…" : limbic.hasSources ? AFFECT_LABEL[dominantAffect(limbic.affect)] : "Resting"}</p>
          </div>
        </div>
        <p className="mt-2 hidden font-mono text-[9px] uppercase leading-relaxed tracking-[0.15em] text-muted-2 lg:block">{LIMBIC_DISCLOSURE}</p>
      </aside>

      {/* Chat */}
      <section className="flex min-h-[70dvh] flex-col overflow-hidden rounded-3xl border border-line-soft bg-ink-2 lg:min-h-0" aria-label="Conversation">
        <header className="flex items-center justify-between gap-3 border-b border-line-soft px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm text-cream">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ background: `rgb(${tint.map((c) => Math.round(c * 255)).join(",")})`, boxShadow: `0 0 10px rgb(${tint.map((c) => Math.round(c * 255)).join(",")})` }}
                aria-hidden
              />
              <span className="truncate">Memory companion · {memorial.name}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              AI memorial demo — responses are simulated using fictional sample memories.
            </p>
          </div>
          {active && active.messages.length > 0 && (
            <div className="flex shrink-0 gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  conversationActions.clear(active.id);
                  toast({ title: "Conversation cleared" });
                }}
              >
                <Eraser className="size-3.5" /> <span className="hidden sm:inline">Clear</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label="Delete conversation"
                onClick={() => {
                  conversationActions.remove(active.id);
                  setActiveId(null);
                  toast({ title: "Conversation deleted" });
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          )}
        </header>

        <div ref={scrollRef} className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-4 py-6 sm:px-8" aria-live="polite">
          {(!active || active.messages.length === 0) && !thinking && (
            <div className="mx-auto max-w-lg py-10 text-center">
              <p className="font-serif text-2xl text-cream">What would you like to remember?</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                I can only use memories that people chose to share about {memorial.shortName}. I&apos;ll show you where each
                one came from, and tell you when I don&apos;t know.
              </p>
              <div className="mt-6 flex items-start gap-2 rounded-xl border border-line-soft p-3 text-left text-xs leading-relaxed text-muted">
                <Info className="mt-0.5 size-3.5 shrink-0 text-gold" />I am an AI, not {memorial.shortName}. I don&apos;t have{" "}
                {memorial.pronouns.possessive} thoughts, feelings or consciousness.
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {active?.messages.map((message) =>
              message.role === "user" ? (
                <motion.div key={message.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-cream/[0.08] px-4 py-2.5 text-[15px] text-cream">{message.text}</p>
                  <time className="mt-1 text-[10px] text-muted-2" dateTime={message.at}>
                    {formatTime(message.at)}
                  </time>
                </motion.div>
              ) : (
                <motion.div key={message.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
                  <ReplyView reply={message.reply} />
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] text-muted-2">
                    <time dateTime={message.at}>{formatTime(message.at)}</time>
                    <span>· {message.reply.consideredCount} shared memories searched · 0 private capsules (never accessible)</span>
                  </div>
                </motion.div>
              ),
            )}
          </AnimatePresence>
          {thinking && <TypingIndicator />}
        </div>

        <div className="border-t border-line-soft p-3 sm:p-4">
          {(!active || active.messages.length < 4) && (
            <div className="scrollbar-thin -mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  disabled={thinking}
                  className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs text-cream-dim transition hover:border-gold/40 hover:text-cream disabled:opacity-40"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          <form
            className="flex items-end gap-2 rounded-2xl border border-line bg-ink p-2 focus-within:border-gold/50"
            onSubmit={(e) => {
              e.preventDefault();
              ask(draft);
            }}
          >
            <label htmlFor="chat-input" className="sr-only">
              Ask about {memorial.shortName}
            </label>
            <textarea
              id="chat-input"
              ref={inputRef}
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask(draft);
                }
              }}
              placeholder={`Ask about ${memorial.shortName}…`}
              className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] text-cream placeholder:text-muted-2 focus:outline-none"
            />
            <Button type="submit" variant="primary" className="size-10 shrink-0 px-0" disabled={!draft.trim() || thinking} aria-label="Send">
              <ArrowUp className="size-4" />
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default clientPage(ConversationsPage);
