"use client";

import { ExternalLink, Trash2, XCircle } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/shared/ui";
import { CONTRIBUTION_TYPES, invitationStatus, STATUS_LABEL } from "@/lib/invitation-service";
import { invitationActions } from "@/lib/memory-service/store";
import { cn, contributePath, formatDate, relativeTime } from "@/lib/utilities";
import type { Invitation, InvitationStatus } from "@/types";
import { CopyLinkButton } from "./invite-dialog";

const STATUS_STYLE: Record<InvitationStatus, string> = {
  pending: "border-line text-cream-dim",
  opened: "border-cream/20 text-cream",
  contributed: "border-gold/40 text-gold",
  expired: "border-line text-muted-2",
  revoked: "border-danger/30 text-danger",
};

export const StatusPill = ({ status }: { status: InvitationStatus }) => (
  <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px]", STATUS_STYLE[status])}>
    <span className={cn("size-1.5 rounded-full", status === "contributed" ? "bg-gold" : status === "revoked" ? "bg-danger" : status === "expired" ? "bg-muted-2" : "bg-cream-dim")} />
    {STATUS_LABEL[status]}
  </span>
);

export const InvitationList = ({ invitations, emptyLabel }: { invitations: Invitation[]; emptyLabel: string }) => {
  const toast = useToast();
  const [now] = useState(() => Date.now());

  if (invitations.length === 0)
    return <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">{emptyLabel}</p>;

  return (
    <ul className="space-y-3">
      {invitations.map((inv) => {
        const status = invitationStatus(inv, now);
        const usable = status === "pending" || status === "opened" || status === "contributed";
        return (
          <li key={inv.token} className="rounded-2xl border border-line-soft bg-ink-2 p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="text-[15px] text-cream">{inv.recipientName}</p>
                  <StatusPill status={status} />
                </div>
                {inv.recipientNote && <p className="mt-1 text-xs text-muted">{inv.recipientNote}</p>}
                <p className="mt-3 text-[11px] text-muted-2">
                  Created {formatDate(inv.createdAt)} ·{" "}
                  {status === "expired" ? `expired ${formatDate(inv.expiresAt)}` : `expires ${relativeTime(inv.expiresAt, now)}`}
                  {inv.sharedContributionCount > 0 && ` · ${inv.sharedContributionCount} shared`}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {inv.allowedTypes.map((t) => (
                    <span key={t} className="rounded-full bg-white/[0.04] px-2 py-0.5 text-[10px] text-cream-dim">
                      {CONTRIBUTION_TYPES.find((c) => c.id === t)?.label}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {usable ? (
                  <>
                    <CopyLinkButton token={inv.token} />
                    <a
                      href={contributePath(inv.token)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-xs text-cream-dim transition hover:text-cream"
                      aria-label={`Open contributor view for ${inv.recipientName} in a new tab`}
                    >
                      <ExternalLink className="size-3.5" /> Open
                    </a>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        invitationActions.revoke(inv.token);
                        toast({ title: "Link revoked", description: `${inv.recipientName} can no longer use it.` });
                      }}
                    >
                      <XCircle className="size-3.5" /> Revoke
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      invitationActions.remove(inv.token);
                      toast({ title: "Invitation removed from the list" });
                    }}
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </Button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
};
