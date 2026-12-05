"use client";

/**
 * The PRIVATE contributor vault.
 *
 * - Stored under its own localStorage key, separate from the shared archive.
 * - Every read is scoped to an invitation token: there is no "list everything"
 *   function, so the owner-facing app has no way to enumerate capsules.
 * - Nothing in here is imported by the dashboard, the memory library, or the
 *   companion engine. (`npm run check:privacy` verifies the import boundary.)
 * - Writing a capsule does not touch any owner-visible record, not even the
 *   invitation's status or counters.
 *
 * DEMO LIMITATION: this is plain, unencrypted localStorage in one browser. It
 * demonstrates the data-flow separation; it is not a security boundary. A
 * production system needs server-side storage, authentication, per-contributor
 * encryption keys, and access control enforced on the server.
 */
import { seedPrivateCapsules } from "@/lib/demo-data/eleanor";
import { createId } from "@/lib/utilities";
import { createPersistedStore } from "@/lib/utilities/persisted-store";
import type { ContributionType, PrivateCapsule, PrivateVaultState } from "@/types";

export const PRIVATE_VAULT_STORAGE_KEY = "iah.v1.private-vault";
const SERVER_EPOCH = Date.parse("2026-01-01T09:00:00.000Z");

const vaultStore = createPersistedStore<PrivateVaultState>(
  PRIVATE_VAULT_STORAGE_KEY,
  (now) => ({ version: 1, capsules: seedPrivateCapsules(now) }),
  SERVER_EPOCH,
);

export type CapsuleInput = {
  token: string;
  memorialId: string;
  contributorName: string;
  title: string;
  body: string;
  category: ContributionType;
  date: string;
  attachmentName?: string;
};

/** Capsules written through ONE invitation link. The only read API. */
export const useCapsulesForToken = (token: string) => {
  const state = vaultStore.use();
  return state.capsules.filter((c) => c.token === token);
};

export const readCapsulesForToken = (token: string) =>
  vaultStore.getSnapshot().capsules.filter((c) => c.token === token);

export const vaultActions = {
  seal(input: CapsuleInput): PrivateCapsule {
    const capsule: PrivateCapsule = {
      id: createId("cap"),
      visibility: "private",
      token: input.token,
      memorialId: input.memorialId,
      contributorName: input.contributorName.trim(),
      title: input.title.trim(),
      body: input.body.trim(),
      category: input.category,
      date: input.date.trim(),
      attachmentName: input.attachmentName,
      createdAt: new Date().toISOString(),
    };
    vaultStore.setState((state) => ({ ...state, capsules: [capsule, ...state.capsules] }));
    return capsule;
  },
  /** A contributor can only delete capsules written through their own link. */
  remove(token: string, id: string) {
    vaultStore.setState((state) => ({
      ...state,
      capsules: state.capsules.filter((c) => !(c.id === id && c.token === token)),
    }));
  },
  /** Used when a memorial is deleted. Returns nothing about the contents. */
  purgeMemorial(memorialId: string) {
    vaultStore.setState((state) => ({
      ...state,
      capsules: state.capsules.filter((c) => c.memorialId !== memorialId),
    }));
  },
  resetDemo() {
    vaultStore.reset();
  },
};
