"use client";

import { clientPage } from "@/components/dashboard/client-page";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/dashboard/app-shell";
import { useToast } from "@/components/shared/toast";
import { Button, Card, Field, Input, Modal, Select, Textarea } from "@/components/shared/ui";
import { memorialActions, settingsActions, useActiveMemorial, useSharedState } from "@/lib/memory-service/store";
import { resetAllDemoData } from "@/lib/privacy/data-lifecycle";
import { cn } from "@/lib/utilities";
import type { Memorial, MotionPreference } from "@/types";

const PRONOUNS = {
  she: { subject: "she", object: "her", possessive: "her" },
  he: { subject: "he", object: "him", possessive: "his" },
  they: { subject: "they", object: "them", possessive: "their" },
};

const ProfileForm = ({ memorial }: { memorial: Memorial }) => {
  const toast = useToast();
  const [form, setForm] = useState({
    name: memorial.name,
    shortName: memorial.shortName,
    relationToOwner: memorial.relationToOwner,
    pronoun: memorial.pronouns.subject as keyof typeof PRONOUNS,
    born: memorial.born,
    died: memorial.died ?? "",
    birthplace: memorial.birthplace,
    intro: memorial.intro,
    companion: memorial.companionEnabled !== false,
  });
  const set = (key: Exclude<keyof typeof form, "companion">, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const valid = form.name.trim().length > 1 && form.shortName.trim().length > 0;

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        memorialActions.update(memorial.id, {
          name: form.name.trim(),
          shortName: form.shortName.trim(),
          relationToOwner: form.relationToOwner.trim(),
          pronouns: PRONOUNS[form.pronoun] ?? PRONOUNS.they,
          born: form.born.trim(),
          died: form.died.trim() || undefined,
          birthplace: form.birthplace.trim(),
          intro: form.intro.trim(),
          companionEnabled: form.companion,
        });
        toast({ title: "Profile saved", tone: "success" });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">{(p) => <Input {...p} value={form.name} onChange={(e) => set("name", e.target.value)} />}</Field>
        <Field label="Name the companion uses">{(p) => <Input {...p} value={form.shortName} onChange={(e) => set("shortName", e.target.value)} />}</Field>
        <Field label="Relationship to you" hint="Used for honest answers, e.g. “I am not your mother.”">
          {(p) => <Input {...p} value={form.relationToOwner} onChange={(e) => set("relationToOwner", e.target.value)} />}
        </Field>
        <Field label="Pronouns">
          {(p) => (
            <Select {...p} value={form.pronoun} onChange={(e) => set("pronoun", e.target.value)}>
              <option value="she">she / her</option>
              <option value="he">he / him</option>
              <option value="they">they / them</option>
            </Select>
          )}
        </Field>
        <Field label="Born">{(p) => <Input {...p} value={form.born} onChange={(e) => set("born", e.target.value)} />}</Field>
        <Field label="Died" optional>
          {(p) => <Input {...p} value={form.died} onChange={(e) => set("died", e.target.value)} />}
        </Field>
      </div>
      <Field label="Place">{(p) => <Input {...p} value={form.birthplace} onChange={(e) => set("birthplace", e.target.value)} />}</Field>
      <Field label="Introduction">{(p) => <Textarea {...p} value={form.intro} onChange={(e) => set("intro", e.target.value)} />}</Field>
      <label className="flex items-start justify-between gap-6 rounded-xl border border-line-soft p-4">
        <span>
          <span className="block text-sm text-cream">Memory companion</span>
          <span className="mt-0.5 block text-xs text-muted">An AI guide that answers only from shared memories, with sources.</span>
        </span>
        <input type="checkbox" className="mt-1 accent-[#c9a063]" checked={form.companion} onChange={(e) => setForm((f) => ({ ...f, companion: e.target.checked }))} />
      </label>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={!valid}>
          Save profile
        </Button>
      </div>
    </form>
  );
};

function SettingsPage() {
  const state = useSharedState();
  const memorial = useActiveMemorial();
  const toast = useToast();
  const [resetOpen, setResetOpen] = useState(false);

  return (
    <>
      <PageHeader eyebrow="Settings" title="Settings" description="Memorial profile, motion, voice, and demo data." />

      {memorial && (
        <Card className="p-6 sm:p-8">
          <h2 className="mb-6 font-serif text-xl text-cream">Memorial profile</h2>
          <ProfileForm key={memorial.id} memorial={memorial} />
        </Card>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-serif text-xl text-cream">Motion</h2>
          <p className="mt-1 text-sm text-muted">“System” follows your device&apos;s reduced-motion preference.</p>
          <div className="mt-5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Motion preference">
            {(["system", "reduced", "full"] as MotionPreference[]).map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={state.settings.motion === m}
                onClick={() => settingsActions.update({ motion: m })}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-sm capitalize transition",
                  state.settings.motion === m ? "border-gold/60 bg-gold/10 text-gold" : "border-line text-cream-dim hover:text-cream",
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-serif text-xl text-cream">Voice</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            I AM HERE never generates speech or imitates a voice. Recordings are shown as silent transcripts, and only when
            authorised.
          </p>
        </Card>

        <Card className="p-6">
          <h2 className="font-serif text-xl text-cream">Account</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Placeholder. This prototype has no sign-in. A production version needs authentication, verified identities for
            memorial owners, and separate contributor sessions.
          </p>
        </Card>

        <Card className="p-6">
          <h2 className="font-serif text-xl text-cream">Demo data</h2>
          <p className="mt-1 text-sm text-muted">Restore Eleanor&apos;s fictional memorial and remove everything you created.</p>
          <Button className="mt-5" onClick={() => setResetOpen(true)}>
            <RotateCcw className="size-4" /> Reset demo
          </Button>
        </Card>
      </div>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Reset the demo?" description="All memorials, memories, invitations, conversations and private capsules in this browser will be replaced by the original fictional demo.">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setResetOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              resetAllDemoData();
              setResetOpen(false);
              toast({ title: "Demo restored", tone: "success" });
            }}
          >
            Reset everything
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default clientPage(SettingsPage);
