"use client";

/**
 * The contributor's side of an invitation link.
 *
 * Writes go to exactly one of two places, decided by the contributor:
 *   - "private" → the private vault (lib/privacy/private-vault). Nothing in the
 *     shared archive changes — not even the invitation's status.
 *   - "shared"  → the shared archive, with a consent record in their name.
 */
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Lock, Share2, Sparkles, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CATEGORY_ICON } from "@/components/conversations/reply-view";
import { LocalAttachment } from "@/components/memories/memory-parts";
import { Plate } from "@/components/shared/plate";
import { useToast } from "@/components/shared/toast";
import { Button, Field, Input, Logo, Modal, Textarea } from "@/components/shared/ui";
import { CONTRIBUTION_TYPES, invitationStatus } from "@/lib/invitation-service";
import { invitationActions, memoryActions, useSharedState } from "@/lib/memory-service/store";
import { useCapsulesForToken, vaultActions } from "@/lib/privacy/private-vault";
import { useHydrated } from "@/lib/utilities/persisted-store";
import { cn, formatDate } from "@/lib/utilities";
import type { ContributionType, Memorial } from "@/types";

type Destination = "private" | "shared";
type Draft = {
  name: string;
  relation: string;
  title: string;
  date: string;
  year: string;
  body: string;
  category: ContributionType;
  attachment?: string;
};

const EASE = [0.22, 1, 0.36, 1] as const;
const CATEGORY_TO_MEMORY = { written: "written", story: "story", photograph: "photograph", voice: "voice", video: "video" } as const;

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="relative min-h-dvh overflow-hidden">
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-[60vh] w-[120vw] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(201,160,99,0.12),transparent_60%)]" />
    <header className="relative mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
      <Logo />
      <span className="text-[10px] uppercase tracking-[0.25em] text-muted">Private invitation</span>
    </header>
    <main className="relative mx-auto max-w-3xl px-5 pb-24">{children}</main>
  </div>
);

const Unavailable = ({ title, body }: { title: string; body: string }) => (
  <Shell>
    <div className="py-32 text-center">
      <Lock className="mx-auto size-6 text-muted" />
      <h1 className="mt-6 font-serif text-3xl text-cream">{title}</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">{body}</p>
      <Link href="/" className="mt-10 inline-block text-xs text-gold hover:underline">
        What is I AM HERE?
      </Link>
    </div>
  </Shell>
);

export const ContributorExperience = ({ token }: { token: string }) => {
  const hydrated = useHydrated();
  const state = useSharedState();
  const [now] = useState(() => Date.now());
  const invitation = state.invitations.find((i) => i.token === token);
  const memorial = state.memorials.find((m) => m.id === invitation?.memorialId);
  const status = invitation ? invitationStatus(invitation, now) : null;

  useEffect(() => {
    if (hydrated && invitation && status !== "expired" && status !== "revoked") invitationActions.markOpened(token);
  }, [hydrated, invitation, status, token]);

  if (!hydrated) return <Shell>{null}</Shell>;
  if (!invitation || !memorial)
    return <Unavailable title="This link isn't valid" body="It may have been typed incorrectly, or the memorial it belonged to has been deleted." />;
  if (status === "revoked")
    return <Unavailable title="This invitation was withdrawn" body="The person who invited you has revoked this link. Anything you shared before remains under the choices you made." />;
  if (status === "expired")
    return <Unavailable title="This invitation has expired" body="Links expire to keep memorials safe. You could ask the person who invited you for a new one." />;

  return <ContributionFlow token={token} memorial={memorial} recipientName={invitation.recipientName} allowedTypes={invitation.allowedTypes} />;
};

const ContributionFlow = ({
  token,
  memorial,
  recipientName,
  allowedTypes,
}: {
  token: string;
  memorial: Memorial;
  recipientName: string;
  allowedTypes: ContributionType[];
}) => {
  const toast = useToast();
  const state = useSharedState();
  const capsules = useCapsulesForToken(token);
  const myShared = useMemo(() => state.memories.filter((m) => m.inviteToken === token), [state.memories, token]);

  const [step, setStep] = useState(0);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<Destination | null>(null);
  const [promoteId, setPromoteId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({
    name: recipientName.length < 40 && !recipientName.includes("“") ? recipientName : "",
    relation: "",
    title: "",
    date: "",
    year: "",
    body: "",
    category: allowedTypes.includes("story") ? "story" : allowedTypes[0],
  });
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const { pronouns, shortName } = memorial;

  const validateWrite = () => {
    const next: Record<string, string> = {};
    if (!draft.name.trim()) next.name = "So the family knows who shared it (if you choose to share).";
    if (draft.title.trim().length < 3) next.title = "Give your memory a short title.";
    if (draft.body.trim().length < 12) next.body = "Write at least a sentence.";
    if (!/^\d{4}$/.test(draft.year.trim())) next.year = "An approximate four-digit year.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const next = () => {
    if (step === 0 && !validateWrite()) return;
    if (step === 1 && !destination) {
      setErrors({ destination: "Choose where this memory should go." });
      return;
    }
    setErrors({});
    setStep((s) => s + 1);
  };

  const submit = () => {
    if (destination === "shared" && !consent) {
      setErrors({ consent: "Please confirm before sharing." });
      return;
    }
    if (destination === "private") {
      vaultActions.seal({
        token,
        memorialId: memorial.id,
        contributorName: draft.name,
        title: draft.title,
        body: draft.body,
        category: draft.category,
        date: draft.date || draft.year,
        attachmentName: draft.attachment,
      });
      toast({ title: "Sealed privately", description: "Only you can see it, through this link.", tone: "private" });
    } else {
      const year = Number(draft.year);
      const born = Number(memorial.born) || year;
      const age = year - born;
      memoryActions.addFromContributor(token, {
        title: draft.title,
        description: draft.body,
        category: CATEGORY_TO_MEMORY[draft.category],
        date: draft.date || draft.year,
        year,
        era: age < 13 ? "childhood" : age < 25 ? "youth" : age < 55 ? "adulthood" : "later",
        tags: ["friendship"],
        contributorName: draft.name,
        contributorRelation: draft.relation || "a friend",
        attachmentName: draft.attachment,
      });
      toast({ title: "Shared with the memorial", description: `Credited to ${draft.name}.`, tone: "success" });
    }
    setSubmitted(destination);
  };

  const writeAnother = () => {
    setDraft((d) => ({ ...d, title: "", date: "", year: "", body: "", attachment: undefined }));
    setDestination(null);
    setConsent(false);
    setSubmitted(null);
    setStep(0);
  };

  const promoteCapsule = capsules.find((c) => c.id === promoteId);

  return (
    <Shell>
      {/* Intro */}
      <motion.section className="pt-10 text-center sm:pt-16" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, ease: EASE }}>
        <Plate seed={memorial.plateSeed} className="mx-auto size-24 rounded-full" label={`Illustration for ${memorial.name}`} />
        <p className="mt-8 text-[11px] uppercase tracking-[0.3em] text-gold">Someone has invited you to share a memory</p>
        <h1 className="mt-4 font-serif text-4xl text-cream sm:text-5xl">{memorial.name}</h1>
        <p className="mt-2 text-sm text-muted">
          {memorial.kind === "legacy" ? `Born ${memorial.born}` : `${memorial.born} – ${memorial.died ?? ""}`} · {memorial.birthplace}
        </p>
        <p className="mx-auto mt-6 max-w-lg font-serif text-lg italic leading-relaxed text-cream-dim">{memorial.intro}</p>
        <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-muted">
          {memorial.ownerName} is gathering memories of {shortName}. Write whatever you remember — happy or difficult. For
          each memory, <span className="text-cream">you</span> decide whether it stays private or is shared.
        </p>
      </motion.section>

      {/* Flow */}
      <section className="mt-14 rounded-3xl border border-line-soft bg-ink-2 p-5 sm:p-8" aria-label="Share a memory">
        {submitted ? (
          <motion.div className="py-8 text-center" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
            <span className={cn("mx-auto flex size-14 items-center justify-center rounded-full", submitted === "private" ? "bg-sealed/15 text-sealed" : "bg-gold/15 text-gold")}>
              {submitted === "private" ? <Lock className="size-6" /> : <Check className="size-6" />}
            </span>
            <p className="mt-6 font-serif text-2xl text-cream">{submitted === "private" ? "Kept between you and the memory." : "Thank you for sharing."}</p>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
              {submitted === "private"
                ? `Your memory is sealed. ${memorial.ownerName} can't see it, isn't told it exists, and the companion can't use it.`
                : `Your memory is now part of ${shortName}'s archive, credited to you. You can withdraw it at any time from this page.`}
            </p>
            <Button className="mt-8" onClick={writeAnother}>
              Write another memory
            </Button>
          </motion.div>
        ) : (
          <>
            <ol className="mb-8 flex items-center gap-3 text-xs" aria-label="Steps">
              {["Write", "Choose", "Review"].map((label, i) => (
                <li key={label} className="flex items-center gap-3">
                  <span className={cn("flex size-6 items-center justify-center rounded-full border text-[11px]", i <= step ? "border-gold text-gold" : "border-line text-muted")}>
                    {i < step ? <Check className="size-3" /> : i + 1}
                  </span>
                  <span className={i === step ? "text-cream" : "text-muted"}>{label}</span>
                  {i < 2 && <span className="h-px w-6 bg-line sm:w-12" aria-hidden />}
                </li>
              ))}
            </ol>

            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.35, ease: EASE }}>
                {step === 0 && (
                  <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Your name" error={errors.name}>
                        {(p) => <Input {...p} value={draft.name} onChange={(e) => set("name", e.target.value)} />}
                      </Field>
                      <Field label={`How you knew ${shortName}`} optional>
                        {(p) => <Input {...p} value={draft.relation} onChange={(e) => set("relation", e.target.value)} placeholder={`${pronouns.possessive} childhood friend`} />}
                      </Field>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-medium text-cream-dim">What kind of memory?</p>
                      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Kind of memory">
                        {CONTRIBUTION_TYPES.filter((t) => allowedTypes.includes(t.id)).map((t) => {
                          const Icon = CATEGORY_ICON[CATEGORY_TO_MEMORY[t.id]];
                          return (
                            <button
                              key={t.id}
                              role="radio"
                              aria-checked={draft.category === t.id}
                              onClick={() => set("category", t.id)}
                              className={cn(
                                "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition",
                                draft.category === t.id ? "border-gold/60 bg-gold/10 text-gold" : "border-line text-cream-dim",
                              )}
                            >
                              <Icon className="size-3" /> {t.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <Field label="Title" error={errors.title}>
                      {(p) => <Input {...p} value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="The summer we worked at the pier café" />}
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Approximate year" error={errors.year}>
                        {(p) => <Input {...p} inputMode="numeric" value={draft.year} onChange={(e) => set("year", e.target.value)} placeholder="1978" />}
                      </Field>
                      <Field label="When, in your words" optional>
                        {(p) => <Input {...p} value={draft.date} onChange={(e) => set("date", e.target.value)} placeholder="The summer before university" />}
                      </Field>
                    </div>
                    <Field label="Describe the experience" error={errors.body} hint="Good memories and hard ones are both welcome. Write it the way you'd tell it.">
                      {(p) => <Textarea {...p} value={draft.body} onChange={(e) => set("body", e.target.value)} className="min-h-40" />}
                    </Field>
                    {(draft.category === "photograph" || draft.category === "voice" || draft.category === "video") && (
                      <div>
                        <LocalAttachment onChange={(n) => set("attachment", n)} existingName={draft.attachment} />
                        <p className="mt-2 text-[11px] text-muted">Only attach material you have the right to share. In this demo the file never leaves your device.</p>
                      </div>
                    )}
                  </div>
                )}

                {step === 1 && (
                  <div>
                    <p className="font-serif text-2xl text-cream">Where should this memory go?</p>
                    <p className="mt-2 text-sm text-muted">This choice is yours alone. You can change your mind later from this page.</p>
                    <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Destination">
                      {([
                        {
                          id: "private" as const,
                          icon: Lock,
                          title: "Keep it private",
                          lines: [`Only you can see it, through this link`, `${memorial.ownerName} can't see it — or know it exists`, "The companion never uses it"],
                        },
                        {
                          id: "shared" as const,
                          icon: Share2,
                          title: "Share with the memorial",
                          lines: [`${memorial.ownerName} and the family can read it`, "The companion may quote it, credited to you", "You can withdraw it at any time"],
                        },
                      ]).map((o) => {
                        const Icon = o.icon;
                        const on = destination === o.id;
                        return (
                          <button
                            key={o.id}
                            role="radio"
                            aria-checked={on}
                            onClick={() => setDestination(o.id)}
                            className={cn(
                              "rounded-2xl border p-5 text-left transition",
                              on ? (o.id === "private" ? "border-sealed/60 bg-sealed/[0.07]" : "border-gold/60 bg-gold/[0.07]") : "border-line hover:border-line",
                            )}
                          >
                            <Icon className={cn("size-5", o.id === "private" ? "text-sealed" : "text-gold")} />
                            <p className="mt-3 font-serif text-xl text-cream">{o.title}</p>
                            <ul className="mt-3 space-y-1.5">
                              {o.lines.map((l) => (
                                <li key={l} className="flex gap-2 text-xs leading-relaxed text-muted">
                                  <span className="mt-1.5 h-px w-2.5 shrink-0 bg-current" />
                                  {l}
                                </li>
                              ))}
                            </ul>
                          </button>
                        );
                      })}
                    </div>
                    {errors.destination && <p className="mt-3 text-xs text-danger">{errors.destination}</p>}
                  </div>
                )}

                {step === 2 && destination && (
                  <div className="space-y-5">
                    <p className="font-serif text-2xl text-cream">Review your memory</p>
                    <div className="rounded-2xl border border-line bg-ink p-5">
                      <p className="text-[11px] text-muted">
                        {draft.name}
                        {draft.relation && `, ${draft.relation}`} · {draft.date || draft.year}
                      </p>
                      <p className="mt-2 font-serif text-xl text-cream">{draft.title}</p>
                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-cream-dim">{draft.body}</p>
                      {draft.attachment && <p className="mt-3 text-[11px] text-muted">Attachment (local preview only): {draft.attachment}</p>}
                    </div>
                    <div className={cn("flex items-start gap-3 rounded-2xl border p-4", destination === "private" ? "border-sealed/30 bg-sealed/[0.05]" : "border-gold/30 bg-gold/[0.05]")}>
                      {destination === "private" ? <Lock className="mt-0.5 size-4 shrink-0 text-sealed" /> : <Sparkles className="mt-0.5 size-4 shrink-0 text-gold" />}
                      <div className="text-sm">
                        <p className="text-cream">{destination === "private" ? "Private capsule" : "Shared with the memorial"}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {destination === "private"
                            ? "Stored separately from the memorial archive. It will not be shown to the family, other contributors, or the companion."
                            : "Added to the shared archive with a consent record in your name."}
                        </p>
                      </div>
                    </div>
                    {destination === "shared" && (
                      <div>
                        <label className="flex items-start gap-3 text-sm leading-relaxed text-cream-dim">
                          <input type="checkbox" className="mt-1 accent-[#c9a063]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                          I have the right to share this, and I agree it can be read by the family and quoted by the memorial
                          companion, credited to me.
                        </label>
                        {errors.consent && <p className="ml-7 mt-1 text-xs text-danger">{errors.consent}</p>}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 flex items-center justify-between border-t border-line-soft pt-5">
              <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                <ArrowLeft className="size-4" /> Back
              </Button>
              {step < 2 ? (
                <Button variant="primary" onClick={next}>
                  Continue <ArrowRight className="size-4" />
                </Button>
              ) : (
                <Button variant="primary" onClick={submit}>
                  {destination === "private" ? "Seal privately" : "Share memory"}
                </Button>
              )}
            </div>
          </>
        )}
      </section>

      {/* Your contributions */}
      <section className="mt-14" aria-labelledby="mine-title">
        <h2 id="mine-title" className="font-serif text-2xl text-cream">
          Your contributions through this link
        </h2>
        <p className="mt-1 text-sm text-muted">Only you see this list.</p>
        {capsules.length + myShared.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Nothing yet.</p>
        ) : (
          <ul className="mt-6 space-y-3">
            {capsules.map((c) => (
              <li key={c.id} className="rounded-2xl border border-sealed/25 bg-[#0f1216] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sealed/40 px-2.5 py-0.5 text-[11px] text-sealed">
                    <Lock className="size-3" /> Private · only you
                  </span>
                  <span className="text-[11px] text-muted">{formatDate(c.createdAt)}</span>
                </div>
                <p className="mt-3 font-serif text-lg text-cream">{c.title}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{c.body}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setPromoteId(c.id)}>
                    <Share2 className="size-3.5" /> Share with memorial
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      vaultActions.remove(token, c.id);
                      toast({ title: "Private memory deleted", tone: "private" });
                    }}
                  >
                    <Trash2 className="size-3.5" /> Delete
                  </Button>
                </div>
              </li>
            ))}
            {myShared.map((m) => (
              <li key={m.id} className="rounded-2xl border border-gold/25 bg-ink-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-2.5 py-0.5 text-[11px] text-gold">
                    <Sparkles className="size-3" /> Shared with memorial
                  </span>
                  <span className="text-[11px] text-muted">{formatDate(m.createdAt)}</span>
                </div>
                <p className="mt-3 font-serif text-lg text-cream">{m.title}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{m.description}</p>
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-4"
                  onClick={() => {
                    memoryActions.withdrawFromContributor(token, m.id, m.contributor.name);
                    toast({ title: "Withdrawn", description: "Removed from the archive and the companion." });
                  }}
                >
                  <Undo2 className="size-3.5" /> Withdraw consent
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-14 rounded-2xl border border-line-soft p-4 text-xs leading-relaxed text-muted">
        <span className="text-cream-dim">Prototype note.</span> This page runs in the same browser as the memorial owner&apos;s
        demo, so private capsules are kept in a separate local store rather than on a secure server. In a real product, this
        page would belong to the contributor&apos;s own authenticated session, and private capsules would be encrypted and
        access-controlled on the server.
      </p>

      <Modal
        open={!!promoteCapsule}
        onClose={() => setPromoteId(null)}
        title="Share this memory with the memorial?"
        description={`${memorial.ownerName} and the family will be able to read it, and the companion may quote it, credited to you. You can withdraw it later.`}
      >
        {promoteCapsule && (
          <div className="space-y-5">
            <p className="rounded-xl border border-line bg-ink p-4 font-serif text-lg text-cream">{promoteCapsule.title}</p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setPromoteId(null)}>
                Keep private
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const year = Number(promoteCapsule.date.match(/\d{4}/)?.[0]) || Number(memorial.born) + 30;
                  memoryActions.addFromContributor(token, {
                    title: promoteCapsule.title,
                    description: promoteCapsule.body,
                    category: CATEGORY_TO_MEMORY[promoteCapsule.category],
                    date: promoteCapsule.date,
                    year,
                    era: "adulthood",
                    tags: ["friendship"],
                    contributorName: promoteCapsule.contributorName,
                    contributorRelation: "a friend",
                  });
                  vaultActions.remove(token, promoteCapsule.id);
                  setPromoteId(null);
                  toast({ title: "Now shared with the memorial", tone: "success" });
                }}
              >
                I agree — share it
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Shell>
  );
};
