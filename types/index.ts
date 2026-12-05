/**
 * Domain types for I AM HERE.
 *
 * The most important distinction in this file is between `SharedMemory`
 * (part of the memorial archive, visible to the family and to the companion)
 * and `PrivateCapsule` (visible only to the contributor who wrote it).
 * They are deliberately different types with different `visibility` literals,
 * so code that accepts one cannot be handed the other by accident.
 */

export type MemoryCategory =
  | "photograph"
  | "video"
  | "voice"
  | "written"
  | "story"
  | "life-event";

export type LifeEra = "childhood" | "youth" | "adulthood" | "later";

export type Pronouns = {
  subject: string; // she
  object: string; // her
  possessive: string; // her
};

export type MemorialKind = "remembrance" | "legacy";

export type Memorial = {
  id: string;
  kind: MemorialKind;
  name: string; // Eleanor Hart
  shortName: string; // Eleanor
  relationToOwner: string; // "mother"
  pronouns: Pronouns;
  born: string; // "1957"
  died?: string; // "2024"
  birthplace: string;
  intro: string;
  ownerName: string;
  plateSeed: number;
  /** When false, the memory companion is switched off for this memorial. */
  companionEnabled?: boolean;
  /** Small downscaled JPEG data URL chosen by the owner. Kept only in this browser; never uploaded. */
  portrait?: string;
  /** A few words the owner chose to describe them. Shared, and read by the Limbic System Simulator. */
  traits?: string[];
  createdAt: string;
};

export type Contributor = {
  name: string;
  relation: string; // "her sister"
};

export type ConsentRecord = {
  grantedBy: string;
  grantedAt: string;
  basis: "owner-upload" | "contributor-shared" | "estate-authorised";
};

export type SharedMemory = {
  id: string;
  memorialId: string;
  visibility: "shared";
  title: string;
  description: string;
  /** Third-person summary used by the companion. Never first person. */
  summary: string;
  category: MemoryCategory;
  date: string; // free-form: "Summer 1966", "2019-04-02"
  year: number;
  era: LifeEra;
  tags: string[];
  contributor: Contributor;
  source: string; // "Photograph from the family album"
  consent: ConsentRecord;
  plateSeed: number;
  attachmentName?: string;
  /** Set when the memory arrived through an invitation link, so its contributor can withdraw it. */
  inviteToken?: string;
  createdAt: string;
};

export type ContributionType = "written" | "story" | "photograph" | "voice" | "video";

export type Invitation = {
  token: string;
  memorialId: string;
  recipientName: string;
  recipientNote: string;
  createdAt: string;
  expiresAt: string;
  allowedTypes: ContributionType[];
  revoked: boolean;
  openedAt?: string;
  /**
   * Only shared contributions are counted here. Private capsules never touch
   * any owner-visible record — not even this counter.
   */
  sharedContributionCount: number;
};

export type InvitationStatus = "pending" | "opened" | "contributed" | "expired" | "revoked";

export type PrivateCapsule = {
  id: string;
  visibility: "private";
  token: string;
  memorialId: string;
  contributorName: string;
  title: string;
  body: string;
  category: ContributionType;
  date: string;
  attachmentName?: string;
  createdAt: string;
};

export type ConsentEvent = {
  id: string;
  memorialId: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
};

export type SourceRef = {
  memoryId: string;
  title: string;
  contributor: Contributor;
  category: MemoryCategory;
  date: string;
};

export type CompanionPoint = {
  text: string;
  source: SourceRef;
};

export type CompanionReplyKind = "answer" | "unknown" | "identity" | "greeting";

export type CompanionReply = {
  kind: CompanionReplyKind;
  intro: string;
  points: CompanionPoint[];
  interpretation?: string;
  closing?: string;
  /** How many shared memories were considered. Private capsules are never inputs. */
  consideredCount: number;
};

export type ChatMessage =
  | { id: string; role: "user"; text: string; at: string }
  | { id: string; role: "companion"; reply: CompanionReply; at: string };

export type Conversation = {
  id: string;
  memorialId: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
};

export type VoiceRecording = {
  id: string;
  memorialId: string;
  title: string;
  durationLabel: string;
  recordedOn: string;
  source: string;
  consent: "authorised" | "pending";
  authorisedBy?: string;
  transcript: string;
  contributor: Contributor;
};

export type MotionPreference = "system" | "reduced" | "full";

export type AppSettings = {
  motion: MotionPreference;
};

export type SharedState = {
  version: 1;
  activeMemorialId: string;
  memorials: Memorial[];
  memories: SharedMemory[];
  invitations: Invitation[];
  conversations: Conversation[];
  recordings: VoiceRecording[];
  consentLog: ConsentEvent[];
  settings: AppSettings;
};

export type PrivateVaultState = {
  version: 1;
  capsules: PrivateCapsule[];
};
