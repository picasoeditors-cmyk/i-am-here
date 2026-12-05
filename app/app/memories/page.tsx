"use client";

import { clientPage } from "@/components/dashboard/client-page";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/dashboard/app-shell";
import { CATEGORY_ICON } from "@/components/conversations/reply-view";
import { CATEGORIES, CATEGORY_LABEL, ERAS, MemoryCard, MemoryForm, PrivacyBadge } from "@/components/memories/memory-parts";
import { Plate } from "@/components/shared/plate";
import { useToast } from "@/components/shared/toast";
import { Button, Input, Modal, Select } from "@/components/shared/ui";
import { memoryActions, selectSharedMemories, useActiveMemorial, useSharedState } from "@/lib/memory-service/store";
import { cn, formatDate } from "@/lib/utilities";
import type { MemoryCategory, SharedMemory } from "@/types";

type Sort = "newest" | "chronological";

function MemoriesPage() {
  const state = useSharedState();
  const memorial = useActiveMemorial();
  const toast = useToast();
  const memories = useMemo(() => (memorial ? selectSharedMemories(state, memorial.id) : []), [state, memorial]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<MemoryCategory | "all">("all");
  const [sort, setSort] = useState<Sort>("chronological");
  const [openId, setOpenId] = useState<string | null>(null);
  const [mode, setMode] = useState<"view" | "edit" | "add" | "delete" | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return memories
      .filter((m) => category === "all" || m.category === category)
      .filter(
        (m) =>
          !q ||
          [m.title, m.description, m.contributor.name, m.contributor.relation, m.date, ...m.tags].join(" ").toLowerCase().includes(q),
      )
      .sort((a, b) => (sort === "newest" ? Date.parse(b.createdAt) - Date.parse(a.createdAt) : a.year - b.year));
  }, [memories, category, query, sort]);

  if (!memorial) return null;
  const open = memories.find((m) => m.id === openId);
  const close = () => {
    setMode(null);
    setOpenId(null);
  };
  const defaults = { name: memorial.ownerName, relation: "" };
  const counts = (id: MemoryCategory) => memories.filter((m) => m.category === id).length;

  return (
    <>
      <PageHeader
        eyebrow="Memory library"
        title={`Memories of ${memorial.shortName}`}
        description={`${memories.length} shared memories from ${new Set(memories.map((m) => m.contributor.name)).size} people. Everything here is part of the shared archive and may be used by the companion.`}
        actions={
          <Button variant="primary" onClick={() => setMode("add")}>
            <Plus className="size-4" /> Add a memory
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, stories, people, themes…"
            className="pl-10"
            aria-label="Search memories"
          />
        </div>
        <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="lg:w-52" aria-label="Sort memories">
          <option value="chronological">Through {memorial.pronouns.possessive} life</option>
          <option value="newest">Recently added</option>
        </Select>
      </div>

      <div className="scrollbar-thin -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter by category">
        {[{ id: "all" as const, label: "All" }, ...CATEGORIES].map((c) => {
          const active = category === c.id;
          const count = c.id === "all" ? memories.length : counts(c.id);
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(c.id)}
              className={cn(
                "relative shrink-0 rounded-full px-3.5 py-1.5 text-xs transition",
                active ? "text-ink" : "text-cream-dim hover:text-cream",
              )}
            >
              {active && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-gold" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">
                {c.label} <span className={active ? "text-ink/60" : "text-muted-2"}>{count}</span>
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line py-20 text-center">
          <p className="font-serif text-xl text-cream">No memories match.</p>
          <p className="mt-2 text-sm text-muted">Try another search, or add the memory yourself.</p>
        </div>
      ) : (
        <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((memory) => (
              <MemoryCard
                key={memory.id}
                memory={memory}
                onOpen={() => {
                  setOpenId(memory.id);
                  setMode("view");
                }}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* View */}
      <Modal open={mode === "view" && !!open} onClose={close} title={open?.title ?? ""} wide>
        {open && <MemoryDetail memory={open} onEdit={() => setMode("edit")} onDelete={() => setMode("delete")} />}
      </Modal>

      {/* Add */}
      <Modal open={mode === "add"} onClose={close} title="Add a memory" description="Added memories join the shared archive. You confirm you have the right to share them." wide>
        <MemoryForm
          defaults={defaults}
          submitLabel="Add to archive"
          onCancel={close}
          onSubmit={(input) => {
            memoryActions.add(memorial.id, input);
            toast({ title: "Memory added", description: `“${input.title}” is now part of the shared archive.`, tone: "success" });
            close();
          }}
        />
      </Modal>

      {/* Edit */}
      <Modal open={mode === "edit" && !!open} onClose={close} title="Edit memory" wide>
        {open && (
          <MemoryForm
            memory={open}
            defaults={defaults}
            submitLabel="Save changes"
            onCancel={() => setMode("view")}
            onSubmit={(input) => {
              memoryActions.update(open.id, input);
              toast({ title: "Changes saved", tone: "success" });
              setMode("view");
            }}
          />
        )}
      </Modal>

      {/* Delete */}
      <Modal open={mode === "delete" && !!open} onClose={() => setMode("view")} title="Delete this memory?" description="It will be removed from the archive and the companion will no longer use it. This can't be undone in the demo.">
        {open && (
          <div className="space-y-6">
            <p className="rounded-xl border border-line bg-ink p-4 font-serif text-lg text-cream">{open.title}</p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setMode("view")}>
                Keep it
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  memoryActions.remove(open.id);
                  toast({ title: "Memory deleted", description: "Removed from the archive and the companion's context." });
                  close();
                }}
              >
                <Trash2 className="size-4" /> Delete permanently
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

const MemoryDetail = ({ memory, onEdit, onDelete }: { memory: SharedMemory; onEdit: () => void; onDelete: () => void }) => {
  const Icon = CATEGORY_ICON[memory.category];
  const era = ERAS.find((e) => e.id === memory.era)?.label;
  return (
    <div className="space-y-6">
      {(memory.category === "photograph" || memory.category === "video") && (
        <Plate seed={memory.plateSeed} className="aspect-[16/9] w-full" label={`Illustration standing in for: ${memory.title}`} />
      )}
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <Icon className="size-3.5" /> {CATEGORY_LABEL[memory.category]}
        </span>
        <span>·</span>
        <span>{memory.date}</span>
        <span>·</span>
        <span>{era}</span>
      </div>
      <p className="font-serif text-lg leading-relaxed text-cream">{memory.description}</p>
      {memory.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {memory.tags.map((t) => (
            <span key={t} className="rounded-full bg-white/[0.04] px-2.5 py-1 text-[11px] text-cream-dim">
              {t}
            </span>
          ))}
        </div>
      )}
      <dl className="grid gap-4 rounded-2xl border border-line-soft bg-ink p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-muted">Contributor</dt>
          <dd className="mt-1 text-cream">
            {memory.contributor.name}
            {memory.contributor.relation && <span className="text-muted">, {memory.contributor.relation}</span>}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-muted">Source</dt>
          <dd className="mt-1 text-cream-dim">{memory.source}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-muted">Sharing</dt>
          <dd className="mt-1.5">
            <PrivacyBadge memory={memory} />
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-muted">Consent</dt>
          <dd className="mt-1 text-cream-dim">
            {memory.consent.grantedBy} · {formatDate(memory.consent.grantedAt)}
          </dd>
        </div>
      </dl>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <Button variant="danger" onClick={onDelete}>
          <Trash2 className="size-4" /> Delete
        </Button>
        <Button onClick={onEdit}>
          <Pencil className="size-4" /> Edit
        </Button>
      </div>
    </div>
  );
};

export default clientPage(MemoriesPage);
