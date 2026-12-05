"use client";

/**
 * Deletion and reset operations that must reach BOTH stores.
 * These functions only delete — they never read or return private content.
 */
import { memorialActions, sharedStore } from "@/lib/memory-service/store";
import { vaultActions } from "@/lib/privacy/private-vault";

export const deleteMemorialEverywhere = (memorialId: string) => {
  memorialActions.remove(memorialId);
  vaultActions.purgeMemorial(memorialId);
};

export const resetAllDemoData = () => {
  sharedStore.reset();
  vaultActions.resetDemo();
};

/** Export of the SHARED archive only. Private capsules belong to contributors. */
export const exportSharedArchive = (memorialId: string) => {
  const state = sharedStore.getSnapshot();
  const payload = {
    exportedAt: new Date().toISOString(),
    note: "I AM HERE demo export. Contains shared memorial data only. Private contributor capsules are never included.",
    memorial: state.memorials.find((m) => m.id === memorialId),
    memories: state.memories.filter((m) => m.memorialId === memorialId),
    recordings: state.recordings.filter((r) => r.memorialId === memorialId),
    consentLog: state.consentLog.filter((c) => c.memorialId === memorialId),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `i-am-here-${memorialId}-shared-archive.json`;
  link.click();
  URL.revokeObjectURL(url);
};
