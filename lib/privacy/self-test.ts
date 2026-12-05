"use client";

/**
 * Live privacy self-test, runnable from Privacy & Access.
 *
 * It writes a uniquely-worded canary capsule into the private vault, then checks
 * every owner-facing path (shared store, dashboard selector, companion engine,
 * invitation record) for any trace of it, and finally deletes the canary.
 * This verifies the demo's data flow. It is not a security audit.
 */
import { respond, replyToText } from "@/lib/companion/engine";
import { SHARED_STORAGE_KEY, selectSharedMemories, sharedStore } from "@/lib/memory-service/store";
import { PRIVATE_VAULT_STORAGE_KEY, readCapsulesForToken, vaultActions } from "@/lib/privacy/private-vault";

export type SelfTestStep = {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const runPrivacySelfTest = async (
  memorialId: string,
  onStep: (step: SelfTestStep) => void,
): Promise<SelfTestStep[]> => {
  const steps: SelfTestStep[] = [];
  const push = async (step: SelfTestStep) => {
    steps.push(step);
    onStep(step);
    await wait(420);
  };

  const before = sharedStore.getSnapshot();
  const memorial = before.memorials.find((m) => m.id === memorialId);
  if (!memorial) return steps;
  const invitation = before.invitations.find((i) => i.memorialId === memorialId);
  const token = invitation?.token ?? "__privacy-self-test__";
  const canary = `canary-${Math.random().toString(36).slice(2, 8)}`;
  const invitationBefore = JSON.stringify(invitation ?? null);
  const sharedCountBefore = selectSharedMemories(before, memorialId).length;

  const capsule = vaultActions.seal({
    token,
    memorialId,
    contributorName: "Privacy self-test",
    title: `Lighthouse marmalade ${canary}`,
    body: `A private test sentence about lighthouse marmalade, tagged ${canary}.`,
    category: "written",
    date: "Test",
  });

  const stored = readCapsulesForToken(token).some((c) => c.id === capsule.id);
  const vaultRaw = window.localStorage.getItem(PRIVATE_VAULT_STORAGE_KEY) ?? "";
  await push({
    id: "sealed",
    label: "Private capsule written to the vault",
    passed: stored && vaultRaw.includes(canary),
    detail: `A test capsule containing the marker “${canary}” was sealed under a contributor link.`,
  });

  const after = sharedStore.getSnapshot();
  const sharedRaw = window.localStorage.getItem(SHARED_STORAGE_KEY) ?? "";
  await push({
    id: "archive",
    label: "Shared archive contains no trace of it",
    passed: !JSON.stringify(after).includes(canary) && !sharedRaw.includes(canary),
    detail: "Searched the entire shared store (memories, invitations, conversations, consent log) for the marker.",
  });

  const visible = selectSharedMemories(after, memorialId);
  await push({
    id: "dashboard",
    label: "Family dashboard and library unchanged",
    passed: visible.length === sharedCountBefore && !visible.some((m) => JSON.stringify(m).includes(canary)),
    detail: `${visible.length} shared memories visible before and after — the capsule is not among them.`,
  });

  const reply = respond(`Tell me about the lighthouse marmalade ${canary}`, memorial, visible);
  await push({
    id: "companion",
    label: "Companion cannot retrieve it",
    passed: !replyToText(reply).includes(canary) && !reply.points.some((p) => p.text.includes("marmalade")),
    detail: `Asked the companion directly about the capsule. It answered: “${reply.intro}”`,
  });

  const invitationAfter = JSON.stringify(after.invitations.find((i) => i.token === token) ?? null);
  await push({
    id: "status",
    label: "Invitation status not changed",
    passed: invitationBefore === invitationAfter,
    detail: "Writing a private capsule did not alter the owner-visible invitation record — so its existence isn't revealed either.",
  });

  vaultActions.remove(token, capsule.id);
  const removed = !readCapsulesForToken(token).some((c) => c.id === capsule.id);
  await push({
    id: "cleanup",
    label: "Test capsule deleted",
    passed: removed && !(window.localStorage.getItem(PRIVATE_VAULT_STORAGE_KEY) ?? "").includes(canary),
    detail: "The canary was removed from the vault.",
  });

  return steps;
};
