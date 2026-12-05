"use client";

import { clientPage } from "@/components/dashboard/client-page";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Download, FlaskConical, Loader2, Lock, Minus, Sparkles, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/dashboard/app-shell";
import { InvitationList } from "@/components/contributors/invitation-list";
import { useToast } from "@/components/shared/toast";
import { Button, Card, Field, Input, Modal } from "@/components/shared/ui";
import { invitationStatus } from "@/lib/invitation-service";
import { selectSharedMemories, useActiveMemorial, useSharedState } from "@/lib/memory-service/store";
import { deleteMemorialEverywhere, exportSharedArchive } from "@/lib/privacy/data-lifecycle";
import { runPrivacySelfTest, type SelfTestStep } from "@/lib/privacy/self-test";
import { cn, formatDate } from "@/lib/utilities";

const PERMISSIONS: { capability: string; owner: boolean; contributor: string; companion: boolean }[] = [
  { capability: "Read shared memories", owner: true, contributor: "Own only", companion: true },
  { capability: "Read private capsules", owner: false, contributor: "Own only", companion: false },
  { capability: "Know a private capsule exists", owner: false, contributor: "Own only", companion: false },
  { capability: "Add memories", owner: true, contributor: "Via link", companion: false },
  { capability: "Delete or withdraw a memory", owner: true, contributor: "Own only", companion: false },
  { capability: "Create or revoke invitations", owner: true, contributor: "No", companion: false },
];

const Yes = () => <Check className="mx-auto size-4 text-gold" aria-label="Yes" />;
const No = () => <Minus className="mx-auto size-4 text-muted-2" aria-label="No" />;

function PrivacyPage() {
  const state = useSharedState();
  const memorial = useActiveMemorial();
  const toast = useToast();
  const router = useRouter();
  const [now] = useState(() => Date.now());
  const [steps, setSteps] = useState<SelfTestStep[]>([]);
  const [running, setRunning] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const memories = useMemo(() => (memorial ? selectSharedMemories(state, memorial.id) : []), [state, memorial]);

  if (!memorial) return null;
  const invitations = state.invitations.filter((i) => i.memorialId === memorial.id);
  const active = invitations.filter((i) => ["pending", "opened", "contributed"].includes(invitationStatus(i, now)));
  const expired = invitations.filter((i) => !active.includes(i));
  const log = state.consentLog.filter((c) => c.memorialId === memorial.id);
  const passed = steps.length > 0 && !running && steps.every((s) => s.passed);

  const runTest = async () => {
    setSteps([]);
    setRunning(true);
    const result = await runPrivacySelfTest(memorial.id, (step) => setSteps((all) => [...all, step]));
    setRunning(false);
    const ok = result.every((s) => s.passed);
    toast({
      title: ok ? "Privacy check passed" : "Privacy check failed",
      description: ok ? "The private capsule never reached any owner-facing path." : "See the details on this page.",
      tone: ok ? "private" : "default",
    });
  };

  return (
    <>
      <PageHeader
        eyebrow="Privacy & Access"
        title="Who can see what"
        description="Two separate destinations, and nothing moves between them without the contributor's explicit choice."
      />

      {/* Two destinations */}
      <section className="grid gap-4 md:grid-cols-2" aria-label="The two destinations">
        <Card className="relative overflow-hidden p-6">
          <div className="absolute -right-16 -top-16 size-48 rounded-full bg-gold/[0.08] blur-3xl" aria-hidden />
          <Sparkles className="size-5 text-gold" />
          <p className="mt-4 font-serif text-2xl text-cream">Shared memorial archive</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Memories you added, and memories contributors explicitly chose to share. Visible to you. The companion may
            use them, always with their source.
          </p>
          <p className="mt-6 font-serif text-5xl text-cream">{memories.length}</p>
          <p className="text-xs text-muted">shared memories</p>
        </Card>
        <Card className="relative overflow-hidden border-sealed/20 bg-[#0f1216] p-6">
          <Lock className="size-5 text-sealed" />
          <p className="mt-4 font-serif text-2xl text-cream">Private contributor capsules</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Held in a separate store and readable only through the contributor&apos;s own link. Never shown to you, never
            given to the companion, and never counted here.
          </p>
          <p className="mt-6 font-serif text-5xl text-sealed/60" aria-label="Sealed">
            —
          </p>
          <p className="text-xs text-muted">sealed · not even the number is visible to you</p>
        </Card>
      </section>

      {/* Self test */}
      <section className="mt-8 rounded-3xl border border-line-soft bg-ink-2 p-6 sm:p-8" aria-labelledby="selftest-title">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-xl">
            <h2 id="selftest-title" className="flex items-center gap-2 font-serif text-xl text-cream">
              <FlaskConical className="size-4 text-gold" /> Verify the separation
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Writes a uniquely-marked test capsule into the private vault, then searches the archive, the dashboard
              data, and the companion for any trace of it — and deletes it afterwards. A live check of this demo&apos;s
              data flow, not a security audit.
            </p>
          </div>
          <Button variant="primary" onClick={runTest} disabled={running} className="shrink-0">
            {running ? <Loader2 className="size-4 animate-spin" /> : <FlaskConical className="size-4" />}
            {running ? "Running…" : steps.length ? "Run again" : "Run privacy check"}
          </Button>
        </div>
        <AnimatePresence>
          {steps.length > 0 && (
            <motion.ol className="mt-6 space-y-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {steps.map((s) => (
                <motion.li
                  key={s.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-3 rounded-xl border border-line-soft bg-ink p-3.5"
                >
                  <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", s.passed ? "bg-gold/15 text-gold" : "bg-danger/15 text-danger")}>
                    {s.passed ? <Check className="size-3" /> : <X className="size-3" />}
                  </span>
                  <div>
                    <p className="text-sm text-cream">{s.label}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.detail}</p>
                  </div>
                </motion.li>
              ))}
            </motion.ol>
          )}
        </AnimatePresence>
        {passed && <p className="mt-4 text-sm text-gold">All {steps.length} checks passed.</p>}
      </section>

      {/* Permissions */}
      <section className="mt-10" aria-labelledby="perm-title">
        <h2 id="perm-title" className="mb-4 font-serif text-xl text-cream">
          Access permissions
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-line-soft">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-ink-2 text-xs text-muted">
              <tr>
                <th className="px-4 py-3 text-left font-normal">Capability</th>
                <th className="px-4 py-3 font-normal">Memorial owner</th>
                <th className="px-4 py-3 font-normal">Contributor</th>
                <th className="px-4 py-3 font-normal">Companion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {PERMISSIONS.map((p) => (
                <tr key={p.capability}>
                  <td className="px-4 py-3 text-cream-dim">{p.capability}</td>
                  <td className="px-4 py-3 text-center">{p.owner ? <Yes /> : <No />}</td>
                  <td className="px-4 py-3 text-center text-xs text-cream-dim">{p.contributor}</td>
                  <td className="px-4 py-3 text-center">{p.companion ? <Yes /> : <No />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10" aria-labelledby="links-title">
        <h2 id="links-title" className="mb-4 font-serif text-xl text-cream">
          Active invitation links
        </h2>
        <InvitationList invitations={active} emptyLabel="No active links." />
        <h3 className="mb-4 mt-8 font-serif text-lg text-cream">Expired & revoked links</h3>
        <InvitationList invitations={expired} emptyLabel="None." />
      </section>

      <section className="mt-10" aria-labelledby="consent-title">
        <h2 id="consent-title" className="mb-4 font-serif text-xl text-cream">
          Consent history
        </h2>
        <ol className="divide-y divide-line-soft rounded-2xl border border-line-soft">
          {log.map((c) => (
            <li key={c.id} className="grid gap-1 p-4 sm:grid-cols-[160px_1fr]">
              <time className="text-xs text-muted" dateTime={c.at}>
                {formatDate(c.at)}
              </time>
              <div>
                <p className="text-sm text-cream">
                  {c.action} <span className="text-muted">· {c.actor}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted">{c.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3" aria-label="Your data">
        <Card className="p-5">
          <Download className="size-4 text-gold" />
          <p className="mt-3 text-sm text-cream">Export shared archive</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">A JSON file of the shared archive. Private capsules are never included.</p>
          <Button
            size="sm"
            className="mt-4"
            onClick={() => {
              exportSharedArchive(memorial.id);
              toast({ title: "Export downloaded", description: "Shared archive only." });
            }}
          >
            Download JSON
          </Button>
        </Card>
        <Card className="p-5">
          <Trash2 className="size-4 text-gold" />
          <p className="mt-3 text-sm text-cream">Delete individual memories</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">Open any memory in the library to delete it. Contributors can withdraw theirs from their link.</p>
          <Link href="/app/memories" className="mt-4 inline-flex h-8 items-center rounded-full border border-line px-3 text-xs text-cream-dim hover:text-cream">
            Open library
          </Link>
        </Card>
        <Card className="border-danger/20 p-5">
          <Trash2 className="size-4 text-danger" />
          <p className="mt-3 text-sm text-cream">Delete this memorial</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">Removes every shared memory, invitation, conversation and private capsule linked to it.</p>
          <Button size="sm" variant="danger" className="mt-4" onClick={() => setDeleteOpen(true)}>
            Delete memorial
          </Button>
        </Card>
      </section>
      <p className="mt-4 text-xs text-muted-2">
        Account deletion and authentication are placeholders: this prototype has no accounts. All data lives in this
        browser&apos;s local storage, which is not encrypted.
      </p>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Delete ${memorial.name}?`}
        description="Everything linked to this memorial will be erased from this browser, including contributors' private capsules. This cannot be undone."
      >
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (confirmName.trim() !== memorial.name) return;
            deleteMemorialEverywhere(memorial.id);
            toast({ title: "Memorial deleted" });
            setDeleteOpen(false);
            router.push("/app");
          }}
        >
          <Field label={`Type “${memorial.name}” to confirm`}>
            {(p) => <Input {...p} value={confirmName} onChange={(e) => setConfirmName(e.target.value)} autoComplete="off" />}
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={confirmName.trim() !== memorial.name}>
              Delete permanently
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default clientPage(PrivacyPage);
