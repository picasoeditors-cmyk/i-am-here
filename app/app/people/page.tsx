"use client";

import { clientPage } from "@/components/dashboard/client-page";
import { Link2 } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/dashboard/app-shell";
import { InvitationList } from "@/components/contributors/invitation-list";
import { InviteDialog } from "@/components/contributors/invite-dialog";
import { Plate } from "@/components/shared/plate";
import { Button } from "@/components/shared/ui";
import { invitationStatus } from "@/lib/invitation-service";
import { selectSharedMemories, useActiveMemorial, useSharedState } from "@/lib/memory-service/store";
import { pluralise } from "@/lib/utilities";

function PeoplePage() {
  const state = useSharedState();
  const memorial = useActiveMemorial();
  const [inviteOpen, setInviteOpen] = useState(() => new URLSearchParams(window.location.search).get("invite") === "1");
  const [now] = useState(() => Date.now());

  const memories = useMemo(() => (memorial ? selectSharedMemories(state, memorial.id) : []), [state, memorial]);
  const contributors = useMemo(() => {
    const map = new Map<string, { name: string; relation: string; count: number; seed: number }>();
    for (const m of memories) {
      const entry = map.get(m.contributor.name) ?? { name: m.contributor.name, relation: m.contributor.relation, count: 0, seed: m.plateSeed };
      entry.count += 1;
      map.set(m.contributor.name, entry);
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [memories]);

  if (!memorial) return null;
  const invitations = state.invitations.filter((i) => i.memorialId === memorial.id);
  const active = invitations.filter((i) => ["pending", "opened", "contributed"].includes(invitationStatus(i, now)));
  const inactive = invitations.filter((i) => !active.includes(i));

  return (
    <>
      <PageHeader
        eyebrow="People"
        title="The people who knew them"
        description={`Invite someone who remembers a part of ${memorial.shortName}'s life you never saw. Each invitation is a private, expiring link.`}
        actions={
          <Button variant="primary" onClick={() => setInviteOpen(true)}>
            <Link2 className="size-4" /> Invite someone
          </Button>
        }
      />

      <section aria-labelledby="contributors-title">
        <h2 id="contributors-title" className="mb-4 font-serif text-xl text-cream">
          Contributors
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {contributors.map((c) => (
            <li key={c.name} className="flex items-center gap-4 rounded-2xl border border-line-soft bg-ink-2 p-4">
              <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line font-serif text-lg text-gold">
                {c.name.charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm text-cream">{c.name}</p>
                <p className="truncate text-xs text-muted">{c.relation || "Contributor"}</p>
                <p className="mt-1 text-[11px] text-gold">{pluralise(c.count, "shared memory", "shared memories")}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Only shared memories are counted. Private contributions are never visible here.</p>
      </section>

      <section className="mt-12" aria-labelledby="active-title">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="active-title" className="font-serif text-xl text-cream">
            Active invitations
          </h2>
          <span className="text-xs text-muted">{active.length}</span>
        </div>
        <InvitationList invitations={active} emptyLabel="No active invitations. Invite someone to begin." />
      </section>

      <section className="mt-12" aria-labelledby="inactive-title">
        <h2 id="inactive-title" className="mb-4 font-serif text-xl text-cream">
          Expired & revoked
        </h2>
        <InvitationList invitations={inactive} emptyLabel="Nothing here." />
      </section>

      <section className="mt-12 flex items-center gap-5 overflow-hidden rounded-3xl border border-line-soft bg-ink-2 p-6">
        <Plate seed={23} className="hidden size-24 shrink-0 rounded-2xl sm:block" />
        <div>
          <p className="font-serif text-lg text-cream">See it from the other side</p>
          <p className="mt-1 text-sm text-muted">
            Open any active link to experience what a contributor sees — including the choice to keep a memory private.
          </p>
        </div>
      </section>

      <InviteDialog open={inviteOpen} onClose={() => setInviteOpen(false)} memorial={memorial} />
    </>
  );
}

export default clientPage(PeoplePage);
