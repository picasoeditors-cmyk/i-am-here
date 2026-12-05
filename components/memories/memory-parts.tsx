"use client";

import { motion } from "framer-motion";
import { Check, Paperclip, ShieldCheck, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CATEGORY_ICON } from "@/components/conversations/reply-view";
import { Plate } from "@/components/shared/plate";
import { Button, Field, Input, Select, Textarea } from "@/components/shared/ui";
import type { MemoryInput } from "@/lib/memory-service/store";
import { cn } from "@/lib/utilities";
import type { LifeEra, MemoryCategory, SharedMemory } from "@/types";

export const CATEGORIES: { id: MemoryCategory; label: string }[] = [
  { id: "photograph", label: "Photograph" },
  { id: "video", label: "Video" },
  { id: "voice", label: "Voice" },
  { id: "written", label: "Written memory" },
  { id: "story", label: "Personal story" },
  { id: "life-event", label: "Life event" },
];

export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label])) as Record<MemoryCategory, string>;

export const ERAS: { id: LifeEra; label: string }[] = [
  { id: "childhood", label: "Childhood" },
  { id: "youth", label: "Younger years" },
  { id: "adulthood", label: "Adulthood" },
  { id: "later", label: "Later life" },
];

const BASIS_LABEL: Record<SharedMemory["consent"]["basis"], string> = {
  "owner-upload": "Added by the memorial owner",
  "contributor-shared": "Shared by contributor",
  "estate-authorised": "Authorised by the estate",
};

export const PrivacyBadge = ({ memory }: { memory: SharedMemory }) => (
  <span
    className="inline-flex items-center gap-1 rounded-full border border-gold/25 bg-gold/[0.06] px-2 py-0.5 text-[10px] text-gold"
    title={`${BASIS_LABEL[memory.consent.basis]} · consent from ${memory.consent.grantedBy}`}
  >
    <ShieldCheck className="size-3" aria-hidden />
    Shared with memorial
  </span>
);

export const MemoryCard = ({ memory, onOpen }: { memory: SharedMemory; onOpen: () => void }) => {
  const Icon = CATEGORY_ICON[memory.category];
  const visual = memory.category === "photograph" || memory.category === "video";
  return (
    <motion.button
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.35 }}
      onClick={onOpen}
      className="group flex w-full flex-col overflow-hidden rounded-2xl border border-line-soft bg-ink-2 text-left transition hover:-translate-y-0.5 hover:border-line"
    >
      {visual ? (
        <Plate seed={memory.plateSeed} rounded={false} className="aspect-[16/10] w-full" label={`Illustration standing in for: ${memory.title}`} />
      ) : (
        <div className="relative flex aspect-[16/10] w-full items-end overflow-hidden bg-ink-3 p-5">
          <div className="absolute -right-10 -top-10 size-40 rounded-full bg-gold/[0.07] blur-2xl" aria-hidden />
          <p className="line-clamp-3 font-serif text-[15px] italic leading-snug text-cream-dim">“{memory.description}”</p>
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <p className="flex items-center gap-1.5 text-[11px] text-muted">
          <Icon className="size-3" aria-hidden /> {CATEGORY_LABEL[memory.category]} · {memory.date}
        </p>
        <p className="mt-1.5 font-serif text-lg leading-snug text-cream group-hover:text-white">{memory.title}</p>
        <p className="mt-1 text-xs text-muted">
          {memory.contributor.name}, {memory.contributor.relation}
        </p>
        <div className="mt-auto pt-4">
          <PrivacyBadge memory={memory} />
        </div>
      </div>
    </motion.button>
  );
};

type FormState = {
  title: string;
  description: string;
  category: MemoryCategory;
  date: string;
  year: string;
  era: LifeEra;
  tags: string;
  contributorName: string;
  contributorRelation: string;
};

const fromMemory = (memory: SharedMemory | undefined, defaults: { name: string; relation: string }): FormState => ({
  title: memory?.title ?? "",
  description: memory?.description ?? "",
  category: memory?.category ?? "story",
  date: memory?.date ?? "",
  year: memory ? String(memory.year) : "",
  era: memory?.era ?? "adulthood",
  tags: memory?.tags.join(", ") ?? "",
  contributorName: memory?.contributor.name ?? defaults.name,
  contributorRelation: memory?.contributor.relation ?? defaults.relation,
});

/** Simulated local-only "upload": reads nothing to any server, shows a preview. */
export const LocalAttachment = ({
  onChange,
  existingName,
}: {
  onChange: (name: string | undefined) => void;
  existingName?: string;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [name, setName] = useState(existingName);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
    setName(file.name);
    setProgress(0);
    const started = performance.now();
    const tick = () => {
      const p = Math.min(100, ((performance.now() - started) / 1100) * 100);
      setProgress(p);
      if (p < 100) requestAnimationFrame(tick);
      else onChange(file.name);
    };
    requestAnimationFrame(tick);
  };

  return (
    <div className="rounded-xl border border-dashed border-line p-4">
      <input ref={inputRef} type="file" className="sr-only" accept="image/*,audio/*,video/*,.txt,.pdf" onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex items-center gap-4">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Local preview of the selected file" className="size-14 rounded-lg object-cover" />
        ) : (
          <span className="flex size-14 items-center justify-center rounded-lg bg-ink-3 text-muted">
            {name ? <Paperclip className="size-5" /> : <Upload className="size-5" />}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-cream-dim">{name ?? "Attach a file (optional)"}</p>
          {progress !== null && progress < 100 ? (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Preparing local preview">
              <div className="h-full bg-gold transition-[width]" style={{ width: `${progress}%` }} />
            </div>
          ) : name ? (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-gold">
              <Check className="size-3" /> Local preview only — never uploaded
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-muted">Stays on this device. Nothing is sent to a server.</p>
          )}
        </div>
        <Button size="sm" onClick={() => inputRef.current?.click()}>
          {name ? "Replace" : "Choose"}
        </Button>
      </div>
    </div>
  );
};

export const MemoryForm = ({
  memory,
  defaults,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  memory?: SharedMemory;
  defaults: { name: string; relation: string };
  onSubmit: (input: MemoryInput) => void;
  onCancel: () => void;
  submitLabel: string;
}) => {
  const [form, setForm] = useState<FormState>(() => fromMemory(memory, defaults));
  const [attachment, setAttachment] = useState<string | undefined>(memory?.attachmentName);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.title.trim().length < 3) next.title = "Give this memory a short title.";
    if (form.description.trim().length < 12) next.description = "Describe the memory in at least a sentence.";
    const year = Number(form.year);
    if (!form.year || Number.isNaN(year) || year < 1850 || year > 2100) next.year = "Enter an approximate year, e.g. 1974.";
    if (!form.contributorName.trim()) next.contributorName = "Who is this memory from?";
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      title: form.title,
      description: form.description,
      category: form.category,
      date: form.date || form.year,
      year,
      era: form.era,
      tags: form.tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      contributorName: form.contributorName,
      contributorRelation: form.contributorRelation,
      attachmentName: attachment,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div>
        <p className="mb-2 text-xs font-medium text-cream-dim">Category</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICON[c.id];
            return (
              <button
                type="button"
                role="radio"
                aria-checked={form.category === c.id}
                key={c.id}
                onClick={() => set("category", c.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition",
                  form.category === c.id ? "border-gold/60 bg-gold/10 text-gold" : "border-line text-cream-dim hover:text-cream",
                )}
              >
                <Icon className="size-3" /> {c.label}
              </button>
            );
          })}
        </div>
      </div>
      <Field label="Title" error={errors.title}>
        {(p) => <Input {...p} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="The kitchen radio" />}
      </Field>
      <Field label="The memory" error={errors.description} hint="Write it as you remember it. The companion will quote this, credited to the contributor.">
        {(p) => (
          <Textarea {...p} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="She sang along to the radio while she cooked…" />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Approximate year" error={errors.year}>
          {(p) => <Input {...p} inputMode="numeric" value={form.year} onChange={(e) => set("year", e.target.value)} placeholder="1995" />}
        </Field>
        <Field label="Date label" optional>
          {(p) => <Input {...p} value={form.date} onChange={(e) => set("date", e.target.value)} placeholder="Summer 1995" />}
        </Field>
        <Field label="Period of life">
          {(p) => (
            <Select {...p} value={form.era} onChange={(e) => set("era", e.target.value as LifeEra)}>
              {ERAS.map((era) => (
                <option key={era.id} value={era.id}>
                  {era.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contributed by" error={errors.contributorName}>
          {(p) => <Input {...p} value={form.contributorName} onChange={(e) => set("contributorName", e.target.value)} />}
        </Field>
        <Field label="Their relationship" optional>
          {(p) => <Input {...p} value={form.contributorRelation} onChange={(e) => set("contributorRelation", e.target.value)} placeholder="her son" />}
        </Field>
      </div>
      <Field label="Themes" optional hint="Comma-separated, e.g. humour, family, music. Helps the companion find this memory.">
        {(p) => <Input {...p} value={form.tags} onChange={(e) => set("tags", e.target.value)} />}
      </Field>
      <LocalAttachment onChange={setAttachment} existingName={memory?.attachmentName} />
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};
