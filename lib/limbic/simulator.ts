/**
 * Limbic System Simulator.
 *
 * A deterministic model of the *emotional weight* carried by shared memories. It scores text and
 * themes against a small affect lexicon (joy, warmth, longing, sorrow, calm) and turns the result
 * into the signals that animate the interface: heart rate, colour, and how "present" a memorial feels.
 *
 * It does not feel anything, it is not conscious, and it is not the person. It has no runtime imports,
 * so it can only ever see the memories it is handed — never private capsules.
 */

export const AFFECTS = ["joy", "warmth", "longing", "sorrow", "calm"] as const;
export type AffectName = (typeof AFFECTS)[number];
export type Affect = Record<AffectName, number> & { intensity: number };

export const LIMBIC_DISCLOSURE = "A simulation of emotional weight. It does not feel. It is not them.";

export const AFFECT_LABEL: Record<AffectName, string> = {
  joy: "Joy",
  warmth: "Warmth",
  longing: "Longing",
  sorrow: "Sorrow",
  calm: "Calm",
};

/** RGB (0–1) for each affect. Gold warmth, rose joy, silver-blue sorrow. */
export const AFFECT_COLOR: Record<AffectName, [number, number, number]> = {
  joy: [1.0, 0.74, 0.62],
  warmth: [0.94, 0.7, 0.36],
  longing: [0.7, 0.66, 0.86],
  sorrow: [0.55, 0.68, 0.86],
  calm: [0.78, 0.86, 0.8],
};

type Weights = Partial<Record<AffectName, number>>;

/** Word stems → affect weights. Matched at word starts, so "laugh" covers laughed/laughing/laughter. */
const LEXICON: [string, Weights][] = [
  ["laugh", { joy: 1 }], ["smil", { joy: 0.8, warmth: 0.3 }], ["danc", { joy: 0.9 }], ["sing", { joy: 0.6, calm: 0.3 }],
  ["sang", { joy: 0.6, calm: 0.3 }], ["hum", { calm: 0.6, warmth: 0.4 }], ["joke", { joy: 0.8 }], ["fun", { joy: 0.7 }],
  ["happ", { joy: 0.9 }], ["celebrat", { joy: 0.9 }], ["birthday", { joy: 0.7, warmth: 0.3 }], ["wedding", { joy: 0.8, warmth: 0.5 }],
  ["born", { joy: 0.7, warmth: 0.6 }], ["play", { joy: 0.6 }], ["delight", { joy: 0.9 }], ["proud", { joy: 0.6, warmth: 0.5 }],
  ["love", { warmth: 1 }], ["hug", { warmth: 0.9 }], ["held", { warmth: 0.8 }], ["hold", { warmth: 0.7 }], ["kind", { warmth: 0.8 }],
  ["gentle", { warmth: 0.6, calm: 0.5 }], ["tea", { warmth: 0.5, calm: 0.5 }], ["kitchen", { warmth: 0.6 }], ["bak", { warmth: 0.6 }],
  ["cook", { warmth: 0.6 }], ["lemon", { warmth: 0.4, joy: 0.3 }], ["home", { warmth: 0.7 }], ["mother", { warmth: 0.5, longing: 0.3 }],
  ["friend", { warmth: 0.6, joy: 0.3 }], ["sunday", { calm: 0.6, warmth: 0.4 }], ["care", { warmth: 0.7 }], ["letter", { longing: 0.5, warmth: 0.4 }],
  ["miss", { longing: 1 }], ["remember", { longing: 0.6 }], ["still", { longing: 0.4, calm: 0.3 }], ["last", { longing: 0.7, sorrow: 0.3 }],
  ["gone", { longing: 0.6, sorrow: 0.6 }], ["leav", { longing: 0.6 }], ["left", { longing: 0.5 }], ["wish", { longing: 0.8 }],
  ["voicemail", { longing: 0.9 }], ["sea", { longing: 0.5, calm: 0.5 }], ["pier", { longing: 0.5, calm: 0.3 }], ["away", { longing: 0.5 }],
  ["diary", { longing: 0.5, calm: 0.3 }], ["glasses", { longing: 0.5 }], ["october", { longing: 0.4, sorrow: 0.3 }],
  ["died", { sorrow: 1 }], ["death", { sorrow: 1 }], ["funeral", { sorrow: 1 }], ["hospital", { sorrow: 0.8 }], ["ill", { sorrow: 0.7 }],
  ["cried", { sorrow: 0.8 }], ["cry", { sorrow: 0.7 }], ["tears", { sorrow: 0.7, longing: 0.3 }], ["alone", { sorrow: 0.6, longing: 0.6 }],
  ["lonely", { sorrow: 0.6, longing: 0.8 }], ["afraid", { sorrow: 0.6 }], ["worr", { sorrow: 0.6 }], ["hard", { sorrow: 0.4 }],
  ["difficult", { sorrow: 0.6 }], ["lost", { sorrow: 0.7, longing: 0.5 }], ["grief", { sorrow: 1, longing: 0.5 }], ["sad", { sorrow: 0.9 }],
  ["quiet", { calm: 0.8 }], ["calm", { calm: 1 }], ["peace", { calm: 1 }], ["slow", { calm: 0.6 }], ["garden", { calm: 0.7, warmth: 0.3 }],
  ["piano", { calm: 0.6, joy: 0.3 }], ["music", { calm: 0.5, joy: 0.4 }], ["radio", { calm: 0.5, warmth: 0.3 }], ["read", { calm: 0.6 }],
  ["walk", { calm: 0.6 }], ["morning", { calm: 0.5 }], ["rain", { calm: 0.4, longing: 0.4 }], ["window", { longing: 0.4, calm: 0.3 }],
];

/** Theme tags carry weight too — they are chosen deliberately by the people who share. */
const TAG_WEIGHTS: Record<string, Weights> = {
  humour: { joy: 1 }, friendship: { warmth: 0.8, joy: 0.4 }, family: { warmth: 0.9 }, food: { warmth: 0.6 }, kitchen: { warmth: 0.6 },
  music: { calm: 0.6, joy: 0.4 }, sea: { longing: 0.6, calm: 0.5 }, difficult: { sorrow: 1 }, courage: { joy: 0.3, warmth: 0.3 },
  determination: { warmth: 0.3 }, childhood: { joy: 0.5, longing: 0.3 }, youth: { joy: 0.4, longing: 0.3 }, curiosity: { joy: 0.5 },
  work: { calm: 0.3 }, love: { warmth: 1 }, loss: { sorrow: 1, longing: 0.6 }, faith: { calm: 0.8 }, nature: { calm: 0.8 },
};

const NEUTRAL: Affect = { joy: 0, warmth: 0, longing: 0, sorrow: 0, calm: 0, intensity: 0 };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Scores free text (and optional theme tags). Returns normalised affect plus overall intensity. */
export const readAffect = (text: string, tags: string[] = []): Affect => {
  const raw: Record<AffectName, number> = { joy: 0, warmth: 0, longing: 0, sorrow: 0, calm: 0 };
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  let hits = 0;
  for (const word of words) {
    for (const [stem, weights] of LEXICON) {
      if (!word.startsWith(stem)) continue;
      // Very short stems ("ill", "fun", "hum", "sea", "tea") must match the whole word or a plural/inflection.
      if (stem.length <= 3 && word.length > stem.length + 3) continue;
      hits += 1;
      for (const [k, v] of Object.entries(weights) as [AffectName, number][]) raw[k] += v;
    }
  }
  for (const tag of tags) {
    const weights = TAG_WEIGHTS[tag.toLowerCase()];
    if (!weights) continue;
    hits += 0.6;
    for (const [k, v] of Object.entries(weights) as [AffectName, number][]) raw[k] += v * 0.6;
  }
  const total = AFFECTS.reduce((sum, k) => sum + raw[k], 0);
  if (total === 0) return { ...NEUTRAL };
  const result = { ...NEUTRAL };
  for (const k of AFFECTS) result[k] = raw[k] / total;
  result.intensity = clamp01(1 - Math.exp(-hits / 3.5));
  return result;
};

export const memoryAffect = (memory: { title: string; description: string; tags: string[] }) =>
  readAffect(`${memory.title}. ${memory.description}`, memory.tags);

/** Intensity-weighted blend of many affects — the emotional signature of a life, or of one answer. */
export const blendAffects = (affects: Affect[]): Affect => {
  const weight = affects.reduce((s, a) => s + a.intensity, 0);
  if (weight === 0) return { ...NEUTRAL };
  const result = { ...NEUTRAL };
  for (const k of AFFECTS) result[k] = affects.reduce((s, a) => s + a[k] * a.intensity, 0) / weight;
  result.intensity = clamp01(weight / affects.length);
  return result;
};

export const dominantAffect = (affect: Affect): AffectName =>
  AFFECTS.reduce((best, k) => (affect[k] > affect[best] ? k : best), "warmth" as AffectName);

/** Colour of a feeling: affect colours mixed by weight, faded towards ash grey when intensity is low. */
export const affectColor = (affect: Affect): [number, number, number] => {
  const ash: [number, number, number] = [0.72, 0.7, 0.66];
  if (affect.intensity === 0) return ash;
  const mixed: [number, number, number] = [0, 0, 0];
  for (const k of AFFECTS) for (let i = 0; i < 3; i++) mixed[i] += AFFECT_COLOR[k][i] * affect[k];
  const t = 0.35 + affect.intensity * 0.65;
  return [0, 1, 2].map((i) => ash[i] + (mixed[i] - ash[i]) * t) as [number, number, number];
};

/**
 * Resting heart rate the interface beats at. Silent (0) until there is something to remember;
 * joy and sorrow quicken it, calm slows it.
 */
export const heartRate = (affect: Affect, vitality: number) => {
  if (vitality <= 0.02) return 0;
  const arousal = clamp01(0.4 + affect.joy * 0.35 + affect.sorrow * 0.25 + affect.longing * 0.1 - affect.calm * 0.3);
  return Math.round(38 + vitality * 22 + arousal * 18 * Math.max(0.3, affect.intensity));
};

/** How present a memorial feels: grows with memories and with the number of people who remember. */
export const vitalityFor = (memoryCount: number, contributorCount: number) =>
  clamp01(1 - Math.exp(-(memoryCount * 0.22 + contributorCount * 0.3)));
