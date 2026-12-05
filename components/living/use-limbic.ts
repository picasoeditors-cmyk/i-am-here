"use client";

import { useMemo } from "react";
import { affectColor, blendAffects, dominantAffect, heartRate, memoryAffect, vitalityFor, type Affect } from "@/lib/limbic/simulator";
import type { SharedMemory } from "@/types";
import type { TerrainPeak } from "./emotion-terrain";
import type { Rgb } from "./stage";

export type LimbicState = {
  signature: Affect;
  dominant: ReturnType<typeof dominantAffect>;
  vitality: number;
  bpm: number;
  color: Rgb;
  peaks: TerrainPeak[];
  perMemory: Map<string, Affect>;
};

/** Everything the living interface needs, derived from shared memories only. */
export const useLimbic = (memories: Pick<SharedMemory, "id" | "title" | "description" | "tags" | "year" | "contributor">[]): LimbicState =>
  useMemo(() => {
    const perMemory = new Map(memories.map((m) => [m.id, memoryAffect(m)]));
    const signature = blendAffects([...perMemory.values()]);
    const contributors = new Set(memories.map((m) => m.contributor.name)).size;
    const vitality = vitalityFor(memories.length, contributors);
    const years = memories.map((m) => m.year).filter(Boolean);
    const min = Math.min(...years);
    const span = Math.max(1, Math.max(...years) - min);
    const peaks: TerrainPeak[] = memories.map((m) => {
      const affect = perMemory.get(m.id)!;
      return { x: memories.length === 1 ? 0.5 : 0.06 + ((m.year - min) / span) * 0.88, height: 0.22 + affect.intensity * 0.95, color: affectColor(affect) };
    });
    return {
      signature,
      dominant: dominantAffect(signature),
      vitality,
      bpm: heartRate(signature, vitality),
      color: affectColor(signature),
      peaks,
      perMemory,
    };
  }, [memories]);
