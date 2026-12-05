"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, ExternalLink, Link2, Loader2, Lock } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/shared/toast";
import { Button, Field, Input, Modal, Textarea } from "@/components/shared/ui";
import { buildInviteUrl, CONTRIBUTION_TYPES, EXPIRY_OPTIONS, generateToken } from "@/lib/invitation-service";
import { invitationActions } from "@/lib/memory-service/store";
import { cn, contributePath } from "@/lib/utilities";
import type { ContributionType, Invitation, Memorial } from "@/types";

export const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
};

export const CopyLinkButton = ({ token, size = "sm" }: { token: string; size?: "sm" | "md" }) => {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size={size}
      onClick={async () => {
        const ok = await copyText(buildInviteUrl(token));
        setCopied(ok);
        toast({ title: ok ? "Link copied" : "Couldn't copy automatically", description: ok ? "Send it privately to the person you invited." : buildInviteUrl(token) });
        window.setTimeout(() => setCopied(false), 1800);
      }}
    >
      {copied ? <Check className="size-3.5 text-gold" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : "Copy link"}
    </Button>
  );
};

type Phase = "form" | "generating" | "done";

export const InviteDialog = ({ open, onClose, memorial }: { open: boolean; onClose: () => void; memorial: Memorial }) => {
  const [phase, setPhase] = useState<Phase>("form");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [days, setDays] = useState<number>(30);
  const [types, setTypes] = useState<ContributionType[]>(["written", "story", "photograph"]);
  const [errors, setErrors] = useState<{ name?: string; types?: string }>({});
  const [created, setCreated] = useState<Invitation | null>(null);

  const reset = () => {
    setPhase("form");
    setName("");
    setNote("");
    setDays(30);
    setTypes(["written", "story", "photograph"]);
    setErrors({});
    setCreated(null);
  };

  const close = () => {
    onClose();
    window.setTimeout(reset, 300);
  };

  const toggleType = (t: ContributionType) =>
    setTypes((all) => (all.includes(t) ? all.filter((x) => x !== t) : [...all, t]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = "Add a name or a short description, e.g. “Mum's friend from school”.";
    if (types.length === 0) next.types = "Choose at least one kind of contribution.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setPhase("generating");
    window.setTimeout(() => {
      const invitation = invitationActions.create({
        memorialId: memorial.id,
        token: generateToken(),
        recipientName: name,
        recipientNote: note,
        expiresInDays: days,
        allowedTypes: types,
      });
      setCreated(invitation);
      setPhase("done");
    }, 1100);
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={phase === "done" ? "Your private link is ready" : "Invite someone to share"}
      description={
        phase === "done"
          ? "Send it to them privately. Only someone holding this link can contribute."
          : `They'll be able to share memories of ${memorial.shortName}, and choose for each one whether it stays private or joins the memorial.`
      }
      wide
    >
      <AnimatePresence mode="wait">
        {phase === "form" && (
          <motion.form key="form" onSubmit={submit} className="space-y-5" noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Field label="Who are you inviting?" error={errors.name}>
              {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} placeholder="June Abernathy, or “Mum's friend from the bakery”" />}
            </Field>
            <Field label="A note for your own records" optional hint="Only you see this.">
              {(p) => <Textarea {...p} value={note} onChange={(e) => setNote(e.target.value)} className="min-h-20" placeholder="Knew Mum in her twenties." />}
            </Field>
            <div>
              <p className="mb-2 text-xs font-medium text-cream-dim">Link expires after</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Expiry">
                {EXPIRY_OPTIONS.map((o) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={days === o.days}
                    key={o.days}
                    onClick={() => setDays(o.days)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-sm transition",
                      days === o.days ? "border-gold/60 bg-gold/10 text-gold" : "border-line text-cream-dim hover:text-cream",
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-cream-dim">They may contribute</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {CONTRIBUTION_TYPES.map((t) => {
                  const on = types.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition",
                        on ? "border-gold/40 bg-gold/[0.05]" : "border-line hover:border-line",
                      )}
                    >
                      <input type="checkbox" className="mt-0.5 accent-[#c9a063]" checked={on} onChange={() => toggleType(t.id)} />
                      <span>
                        <span className="block text-sm text-cream">{t.label}</span>
                        <span className="block text-[11px] text-muted">{t.hint}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {errors.types && <p className="mt-2 text-xs text-danger">{errors.types}</p>}
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-sealed/25 bg-sealed/[0.04] p-3.5 text-xs leading-relaxed text-muted">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-sealed" />
              Anything they keep private stays private — from you, from everyone, and from the companion. You won&apos;t
              be told whether they wrote anything private.
            </div>
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                <Link2 className="size-4" /> Generate private link
              </Button>
            </div>
          </motion.form>
        )}

        {phase === "generating" && (
          <motion.div key="gen" className="flex flex-col items-center py-14 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status">
            <Loader2 className="size-6 animate-spin text-gold" />
            <p className="mt-4 text-sm text-cream-dim">Generating a private, expiring link…</p>
          </motion.div>
        )}

        {phase === "done" && created && (
          <motion.div key="done" className="space-y-5" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-2 rounded-xl border border-gold/30 bg-ink px-3.5 py-3">
              <Lock className="size-4 shrink-0 text-gold" />
              <code className="min-w-0 flex-1 truncate font-mono text-xs text-cream">{buildInviteUrl(created.token)}</code>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-line-soft p-3">
                <dt className="text-[11px] text-muted">For</dt>
                <dd className="mt-0.5 text-cream">{created.recipientName}</dd>
              </div>
              <div className="rounded-xl border border-line-soft p-3">
                <dt className="text-[11px] text-muted">Expires</dt>
                <dd className="mt-0.5 text-cream">{new Date(created.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</dd>
              </div>
            </dl>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <a href={contributePath(created.token)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm text-cream-dim transition hover:text-cream">
                <ExternalLink className="size-4" /> Preview as contributor
              </a>
              <CopyLinkButton token={created.token} size="md" />
              <Button variant="primary" onClick={close}>
                Done
              </Button>
            </div>
            <p className="text-[11px] leading-relaxed text-muted">
              Demo: the link works in this browser only, because the prototype stores data locally. In production it would
              open the contributor&apos;s own secure session.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
};
