import type { ContributionType, Invitation, InvitationStatus } from "@/types";
import { contributePath } from "@/lib/utilities";

export const EXPIRY_OPTIONS = [
  { days: 1, label: "24 hours" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
] as const;

export const CONTRIBUTION_TYPES: { id: ContributionType; label: string; hint: string }[] = [
  { id: "written", label: "Written memory", hint: "A note, a letter, a reflection" },
  { id: "story", label: "Personal story", hint: "Something you lived through together" },
  { id: "photograph", label: "Photograph", hint: "Only photos you have the right to share" },
  { id: "voice", label: "Voice recording", hint: "Only recordings you have permission to share" },
  { id: "video", label: "Video", hint: "Only videos you have permission to share" },
];

/** 128 bits of randomness, URL-safe. Unguessable enough for a demo link. */
export const generateToken = () => {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
};

export const invitationStatus = (invitation: Invitation, now: number): InvitationStatus => {
  if (invitation.revoked) return "revoked";
  if (Date.parse(invitation.expiresAt) <= now) return "expired";
  if (invitation.sharedContributionCount > 0) return "contributed";
  if (invitation.openedAt) return "opened";
  return "pending";
};

export const isInvitationUsable = (invitation: Invitation | undefined, now: number) =>
  !!invitation && (invitationStatus(invitation, now) === "pending" ||
    invitationStatus(invitation, now) === "opened" ||
    invitationStatus(invitation, now) === "contributed");

export const buildInviteUrl = (token: string) =>
  typeof window === "undefined" ? contributePath(token) : `${window.location.origin}${contributePath(token)}`;

export const STATUS_LABEL: Record<InvitationStatus, string> = {
  pending: "Not opened yet",
  opened: "Opened",
  contributed: "Shared memories",
  expired: "Expired",
  revoked: "Revoked",
};
