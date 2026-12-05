"use client";

/**
 * The SHARED memorial store: everything the family-facing app and the companion
 * are allowed to see. Private contributor capsules are NOT stored here; they
 * live in `lib/privacy/private-vault.ts` under a different storage key.
 */
import { respond } from "@/lib/companion/engine";
import {
  DEMO_MEMORIAL_ID,
  seedConsentLog,
  seedInvitations,
  seedMemorial,
  seedMemories,
  seedRecordings,
} from "@/lib/demo-data/eleanor";
import { createId } from "@/lib/utilities";
import { createPersistedStore } from "@/lib/utilities/persisted-store";
import type {
  AppSettings,
  ChatMessage,
  ContributionType,
  Conversation,
  Invitation,
  Memorial,
  MemoryCategory,
  SharedMemory,
  SharedState,
} from "@/types";

export const SHARED_STORAGE_KEY = "iah.v1.shared-archive";
const SERVER_EPOCH = Date.parse("2026-01-01T09:00:00.000Z");

const seedConversation = (now: number): Conversation => {
  const memorial = seedMemorial(now);
  const memories = seedMemories(now);
  const at = (minutesAgo: number) => new Date(now - 3 * 86_400_000 - minutesAgo * 60_000).toISOString();
  const questions = ["What did she enjoy doing on Sundays?", "Tell me a funny memory."];
  const messages: ChatMessage[] = questions.flatMap((text, i) => [
    { id: `seed_u${i}`, role: "user" as const, text, at: at(20 - i * 6) },
    { id: `seed_c${i}`, role: "companion" as const, reply: respond(text, memorial, memories), at: at(19 - i * 6) },
  ]);
  return {
    id: "conv_seed",
    memorialId: DEMO_MEMORIAL_ID,
    title: "Sundays, and the lemon cake",
    messages,
    createdAt: at(20),
    updatedAt: at(13),
  };
};

export const seedSharedState = (now: number): SharedState => ({
  version: 1,
  activeMemorialId: DEMO_MEMORIAL_ID,
  memorials: [seedMemorial(now)],
  memories: seedMemories(now),
  invitations: seedInvitations(now),
  conversations: [seedConversation(now)],
  recordings: seedRecordings(now),
  consentLog: seedConsentLog(now),
  settings: { motion: "system" },
});

export const sharedStore = createPersistedStore<SharedState>(SHARED_STORAGE_KEY, seedSharedState, SERVER_EPOCH);

export const useSharedState = sharedStore.use;

export const useActiveMemorial = () => {
  const state = useSharedState();
  return state.memorials.find((m) => m.id === state.activeMemorialId) ?? state.memorials[0];
};

/** Shared memories for one memorial. This is the ONLY source the companion reads. */
export const selectSharedMemories = (state: SharedState, memorialId: string) =>
  state.memories.filter((m) => m.memorialId === memorialId && m.visibility === "shared");

const log = (state: SharedState, memorialId: string, actor: string, action: string, detail: string): SharedState => ({
  ...state,
  consentLog: [
    { id: createId("c"), memorialId, at: new Date().toISOString(), actor, action, detail },
    ...state.consentLog,
  ],
});

const ownerOf = (state: SharedState, memorialId: string) =>
  state.memorials.find((m) => m.id === memorialId)?.ownerName ?? "Memorial owner";

export type MemoryInput = {
  title: string;
  description: string;
  category: MemoryCategory;
  date: string;
  year: number;
  era: SharedMemory["era"];
  tags: string[];
  contributorName: string;
  contributorRelation: string;
  attachmentName?: string;
};

const buildMemory = (
  memorialId: string,
  input: MemoryInput,
  basis: SharedMemory["consent"]["basis"],
  grantedBy: string,
): SharedMemory => {
  const now = new Date().toISOString();
  return {
    id: createId("m"),
    memorialId,
    visibility: "shared",
    title: input.title.trim(),
    description: input.description.trim(),
    summary: input.description.trim(),
    category: input.category,
    date: input.date.trim() || "Date unknown",
    year: input.year,
    era: input.era,
    tags: input.tags,
    contributor: { name: input.contributorName.trim(), relation: input.contributorRelation.trim() },
    source:
      basis === "contributor-shared"
        ? "Shared through a private invitation link"
        : input.attachmentName
          ? `Uploaded file (local preview only): ${input.attachmentName}`
          : "Added by the memorial owner",
    consent: { basis, grantedBy, grantedAt: now },
    plateSeed: Math.floor(Math.random() * 90) + 1,
    attachmentName: input.attachmentName,
    createdAt: now,
  };
};

export const memoryActions = {
  add(memorialId: string, input: MemoryInput) {
    sharedStore.setState((state) => {
      const memory = buildMemory(memorialId, input, "owner-upload", ownerOf(state, memorialId));
      return log(
        { ...state, memories: [memory, ...state.memories] },
        memorialId,
        ownerOf(state, memorialId),
        "Memory added",
        `“${memory.title}” added to the shared archive.`,
      );
    });
  },
  update(id: string, input: MemoryInput) {
    sharedStore.setState((state) => ({
      ...state,
      memories: state.memories.map((m) =>
        m.id === id
          ? {
              ...m,
              title: input.title.trim(),
              description: input.description.trim(),
              summary: input.description.trim(),
              category: input.category,
              date: input.date.trim() || m.date,
              year: input.year,
              era: input.era,
              tags: input.tags,
              contributor: { name: input.contributorName.trim(), relation: input.contributorRelation.trim() },
              attachmentName: input.attachmentName ?? m.attachmentName,
            }
          : m,
      ),
    }));
  },
  remove(id: string, actor?: string) {
    sharedStore.setState((state) => {
      const memory = state.memories.find((m) => m.id === id);
      if (!memory) return state;
      return log(
        { ...state, memories: state.memories.filter((m) => m.id !== id) },
        memory.memorialId,
        actor ?? ownerOf(state, memory.memorialId),
        "Memory deleted",
        `“${memory.title}” permanently removed from the archive and from the companion's context.`,
      );
    });
  },
  /** Called only when a contributor explicitly chose "Share with the memorial". */
  addFromContributor(token: string, input: MemoryInput) {
    sharedStore.setState((state) => {
      const invitation = state.invitations.find((i) => i.token === token);
      if (!invitation) return state;
      const memory = { ...buildMemory(invitation.memorialId, input, "contributor-shared", input.contributorName), inviteToken: token };
      return log(
        {
          ...state,
          memories: [memory, ...state.memories],
          invitations: state.invitations.map((i) =>
            i.token === token ? { ...i, sharedContributionCount: i.sharedContributionCount + 1 } : i,
          ),
        },
        invitation.memorialId,
        input.contributorName,
        "Contribution shared",
        `${input.contributorName} chose to share “${memory.title}” with the memorial archive.`,
      );
    });
  },
  /** Contributor withdraws a memory they previously shared. */
  withdrawFromContributor(token: string, memoryId: string, contributorName: string) {
    sharedStore.setState((state) => {
      const invitation = state.invitations.find((i) => i.token === token);
      const memory = state.memories.find((m) => m.id === memoryId);
      if (!invitation || !memory || memory.inviteToken !== token) return state;
      return log(
        {
          ...state,
          memories: state.memories.filter((m) => m.id !== memoryId),
          invitations: state.invitations.map((i) =>
            i.token === token ? { ...i, sharedContributionCount: Math.max(0, i.sharedContributionCount - 1) } : i,
          ),
        },
        invitation.memorialId,
        contributorName,
        "Consent withdrawn",
        `${contributorName} withdrew “${memory.title}”. It was removed from the archive and the companion.`,
      );
    });
  },
};

export const invitationActions = {
  create(input: {
    memorialId: string;
    token: string;
    recipientName: string;
    recipientNote: string;
    expiresInDays: number;
    allowedTypes: ContributionType[];
  }): Invitation {
    const createdAt = new Date().toISOString();
    const invitation: Invitation = {
      token: input.token,
      memorialId: input.memorialId,
      recipientName: input.recipientName.trim(),
      recipientNote: input.recipientNote.trim(),
      createdAt,
      expiresAt: new Date(Date.now() + input.expiresInDays * 86_400_000).toISOString(),
      allowedTypes: input.allowedTypes,
      revoked: false,
      sharedContributionCount: 0,
    };
    sharedStore.setState((state) =>
      log(
        { ...state, invitations: [invitation, ...state.invitations] },
        input.memorialId,
        ownerOf(state, input.memorialId),
        "Invitation created",
        `Private invitation link created for ${invitation.recipientName} (expires in ${input.expiresInDays} day${input.expiresInDays === 1 ? "" : "s"}).`,
      ),
    );
    return invitation;
  },
  revoke(token: string) {
    sharedStore.setState((state) => {
      const invitation = state.invitations.find((i) => i.token === token);
      if (!invitation) return state;
      return log(
        { ...state, invitations: state.invitations.map((i) => (i.token === token ? { ...i, revoked: true } : i)) },
        invitation.memorialId,
        ownerOf(state, invitation.memorialId),
        "Invitation revoked",
        `Link for ${invitation.recipientName} revoked. It can no longer be used to contribute.`,
      );
    });
  },
  remove(token: string) {
    sharedStore.setState((state) => ({ ...state, invitations: state.invitations.filter((i) => i.token !== token) }));
  },
  markOpened(token: string) {
    sharedStore.setState((state) => {
      const invitation = state.invitations.find((i) => i.token === token);
      if (!invitation || invitation.openedAt) return state;
      return {
        ...state,
        invitations: state.invitations.map((i) =>
          i.token === token ? { ...i, openedAt: new Date().toISOString() } : i,
        ),
      };
    });
  },
};

export const conversationActions = {
  create(memorialId: string): string {
    const id = createId("conv");
    const now = new Date().toISOString();
    sharedStore.setState((state) => ({
      ...state,
      conversations: [
        { id, memorialId, title: "New conversation", messages: [], createdAt: now, updatedAt: now },
        ...state.conversations,
      ],
    }));
    return id;
  },
  append(conversationId: string, message: ChatMessage) {
    sharedStore.setState((state) => ({
      ...state,
      conversations: state.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              title:
                c.messages.length === 0 && message.role === "user"
                  ? message.text.slice(0, 48)
                  : c.title,
              messages: [...c.messages, message],
              updatedAt: message.at,
            }
          : c,
      ),
    }));
  },
  clear(conversationId: string) {
    sharedStore.setState((state) => ({
      ...state,
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, messages: [], title: "New conversation" } : c,
      ),
    }));
  },
  remove(conversationId: string) {
    sharedStore.setState((state) => ({
      ...state,
      conversations: state.conversations.filter((c) => c.id !== conversationId),
    }));
  },
};

export const memorialActions = {
  setActive(id: string) {
    sharedStore.setState((state) => ({ ...state, activeMemorialId: id }));
  },
  create(memorial: Omit<Memorial, "id" | "createdAt">, memories: MemoryInput[]): string {
    const id = createId("mem");
    sharedStore.setState((state) => {
      const created: Memorial = { ...memorial, id, createdAt: new Date().toISOString() };
      const built = memories.map((m) => buildMemory(id, m, "owner-upload", memorial.ownerName));
      return log(
        {
          ...state,
          activeMemorialId: id,
          memorials: [...state.memorials, created],
          memories: [...built, ...state.memories],
        },
        id,
        memorial.ownerName,
        "Memorial created",
        `Created as a ${memorial.kind} memorial for ${memorial.name}.`,
      );
    });
    return id;
  },
  update(id: string, patch: Partial<Omit<Memorial, "id">>) {
    sharedStore.setState((state) => ({
      ...state,
      memorials: state.memorials.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  },
  /** Deletes the memorial and every shared record that belongs to it. */
  remove(id: string) {
    sharedStore.setState((state) => {
      const memorials = state.memorials.filter((m) => m.id !== id);
      return {
        ...state,
        memorials,
        activeMemorialId: memorials[0]?.id ?? "",
        memories: state.memories.filter((m) => m.memorialId !== id),
        invitations: state.invitations.filter((i) => i.memorialId !== id),
        conversations: state.conversations.filter((c) => c.memorialId !== id),
        recordings: state.recordings.filter((r) => r.memorialId !== id),
        consentLog: state.consentLog.filter((c) => c.memorialId !== id),
      };
    });
  },
};

export const recordingActions = {
  setConsent(id: string, consent: "authorised" | "pending") {
    sharedStore.setState((state) => {
      const recording = state.recordings.find((r) => r.id === id);
      if (!recording) return state;
      const owner = ownerOf(state, recording.memorialId);
      return log(
        {
          ...state,
          recordings: state.recordings.map((r) =>
            r.id === id
              ? {
                  ...r,
                  consent,
                  authorisedBy: consent === "authorised" ? `${owner} · ${new Date().toLocaleDateString("en-GB")}` : undefined,
                }
              : r,
          ),
        },
        recording.memorialId,
        owner,
        consent === "authorised" ? "Voice recording authorised" : "Voice authorisation withdrawn",
        `“${recording.title}” ${consent === "authorised" ? "may now be played back" : "can no longer be played back"}.`,
      );
    });
  },
};

export const settingsActions = {
  update(patch: Partial<AppSettings>) {
    sharedStore.setState((state) => ({ ...state, settings: { ...state.settings, ...patch } }));
  },
};
