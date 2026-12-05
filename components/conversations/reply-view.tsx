"use client";

import { motion } from "framer-motion";
import { Camera, FileText, Film, Landmark, Mic, Quote, ShieldQuestion, Sparkles } from "lucide-react";
import { pointLead } from "@/lib/companion/engine";
import { cn } from "@/lib/utilities";
import type { CompanionReply, MemoryCategory } from "@/types";

export const CATEGORY_ICON: Record<MemoryCategory, typeof Camera> = {
  photograph: Camera,
  video: Film,
  voice: Mic,
  written: FileText,
  story: Quote,
  "life-event": Landmark,
};

export const TypingIndicator = () => (
  <div className="flex items-center gap-1.5 px-1 py-2" role="status" aria-label="The companion is looking through shared memories">
    {[0, 1, 2].map((i) => (
      <motion.span
        key={i}
        className="size-1.5 rounded-full bg-gold"
        animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
        transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.18 }}
      />
    ))}
    <span className="ml-2 text-xs text-muted">Searching shared memories…</span>
  </div>
);

export const ReplyView = ({ reply, compact = false }: { reply: CompanionReply; compact?: boolean }) => (
  <div className="space-y-4">
    {reply.kind === "identity" && (
      <p className="inline-flex items-center gap-1.5 rounded-full border border-sealed/30 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-sealed">
        <ShieldQuestion className="size-3" /> Honest answer
      </p>
    )}
    <p className={cn("leading-relaxed text-cream", compact ? "text-sm" : "text-[15px]")}>{reply.intro}</p>

    {reply.points.length > 0 && (
      <ul className="space-y-3">
        {reply.points.map((point, i) => {
          const Icon = CATEGORY_ICON[point.source.category];
          return (
            <motion.li
              key={point.source.memoryId}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.18, duration: 0.5 }}
              className="rounded-xl border border-line-soft bg-ink/60 p-3.5"
            >
              <p className="flex items-center gap-2 text-[11px] text-muted">
                <span className="rounded bg-gold/10 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.16em] text-gold">
                  Documented
                </span>
                <span className="truncate">{pointLead(point.source)}</span>
              </p>
              <p className={cn("mt-2 leading-relaxed text-cream-dim", compact ? "text-[13px]" : "text-sm")}>{point.text}</p>
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-2">
                <Icon className="size-3" aria-hidden />
                <span className="text-muted">Source:</span> “{point.source.title}” · {point.source.date}
              </p>
            </motion.li>
          );
        })}
      </ul>
    )}

    {reply.interpretation && (
      <div className="flex gap-2.5 rounded-xl border border-dashed border-gold/25 p-3.5">
        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-gold/80" aria-hidden />
        <p className="text-xs leading-relaxed text-cream-dim">
          <span className="mr-1 font-medium text-gold">Interpretation.</span>
          {reply.interpretation}
        </p>
      </div>
    )}

    {reply.closing && <p className={cn("leading-relaxed text-cream-dim", compact ? "text-[13px]" : "text-sm")}>{reply.closing}</p>}
  </div>
);
