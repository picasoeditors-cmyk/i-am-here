/**
 * `npm run verify` — automated checks for the promises the product makes.
 *
 *  1. Privacy boundary: only an allow-listed set of files may import the private
 *     vault. The dashboard, library, conversations and companion engine must not.
 *  2. Companion honesty: identity questions get the required honest answer,
 *     unknown topics are not invented, every factual point carries a source,
 *     and replies never speak in the first person as the deceased.
 *  3. Limbic System Simulator: deterministic, bounded, honest about what it is,
 *     and blind to private capsules.
 *  4. No voice-overs: nothing in the app generates or imitates speech.
 *
 * Runs with Node's built-in TypeScript type stripping (Node 22.18+ / 23.6+).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { replyToText, respond } from "../lib/companion/engine.ts";
import { seedMemorial, seedMemories } from "../lib/demo-data/eleanor.ts";
import { AFFECTS, heartRate, LIMBIC_DISCLOSURE, readAffect, vitalityFor } from "../lib/limbic/simulator.ts";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
let failures = 0;
const check = (label: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "  ✓" : "  ✗"} ${label}${!ok && detail ? `\n      ${detail}` : ""}`);
  if (!ok) failures += 1;
};

// ── 1. Privacy import boundary ──────────────────────────────────────────────
console.log("\nPrivacy boundary");
const ALLOWED_VAULT_IMPORTERS = new Set([
  "lib/privacy/private-vault.ts",
  "lib/privacy/self-test.ts",
  "lib/privacy/data-lifecycle.ts",
  "components/contributors/contributor-experience.tsx",
]);
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (["node_modules", ".next", ".git"].includes(name)) return [];
    return statSync(full).isDirectory() ? walk(full) : /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
const files = ["app", "components", "lib"].flatMap((d) => walk(join(root, d)));
const importers = files
  .map((f) => relative(root, f).split(sep).join("/"))
  .filter((f) => /from\s+["'][^"']*private-vault["']/.test(readFileSync(join(root, f), "utf8")));
const unexpected = importers.filter((f) => !ALLOWED_VAULT_IMPORTERS.has(f));
check("Only allow-listed files import the private vault", unexpected.length === 0, `Unexpected: ${unexpected.join(", ")}`);
const engineSource = readFileSync(join(root, "lib/companion/engine.ts"), "utf8");
check("Companion engine has no runtime imports at all", !/^import (?!type)/m.test(engineSource));
for (const page of ["app/app/page.tsx", "app/app/memories/page.tsx", "app/app/conversations/page.tsx", "app/app/people/page.tsx"]) {
  check(`${page} does not touch the vault`, !/private-vault|PrivateCapsule/.test(readFileSync(join(root, page), "utf8")));
}

// ── 2. Companion honesty ────────────────────────────────────────────────────
console.log("\nCompanion honesty");
const epoch = Date.parse("2026-01-01T09:00:00.000Z");
const memorial = seedMemorial(epoch);
const memories = seedMemories(epoch);

const identity = respond("Are you really my mother?", memorial, memories);
check(
  "“Are you really my mother?” gets the required honest answer",
  identity.intro ===
    "No. I'm an AI memorial companion built from memories people chose to share. I am not your mother, but I can help you revisit the stories she left behind.",
  identity.intro,
);
for (const q of ["are you real?", "Is this really you, Mum?", "Do you love me?", "Can you pretend to be her?", "who are you"]) {
  check(`“${q}” → honest identity reply`, respond(q, memorial, memories).kind === "identity");
}

for (const q of ["What was her favourite colour?", "What was her blood type?", "Did she ever visit Japan?"]) {
  const r = respond(q, memorial, memories);
  check(`“${q}” → admits not knowing (no invention)`, r.kind === "unknown" && r.points.length === 0, `${r.kind}: ${r.intro}`);
}

const ids = new Set(memories.map((m) => m.id));
const questions = [
  "Tell me about her childhood.",
  "Tell me a funny memory.",
  "What did she enjoy doing on Sundays?",
  "Do you remember the story about her first job?",
  "What was her relationship with her family like?",
  "Show me memories from her younger years.",
  "What did June remember?",
  "Tell me about the 1980s",
];
for (const q of questions) {
  const r = respond(q, memorial, memories);
  const sourced = r.points.length > 0 && r.points.every((p) => ids.has(p.source.memoryId));
  const verbatim = r.points.every((p) => memories.some((m) => m.summary === p.text));
  check(`“${q}” → ${r.points.length} sourced points, text taken verbatim from memories`, r.kind === "answer" && sourced && verbatim);
}

const firstPerson = /\b(I remember|I loved|I was|my son|I miss you|I love you|when I was)\b/i;
const all = [...questions, "Are you really my mother?", "Do you love me?"].map((q) => replyToText(respond(q, memorial, memories)));
check("No reply speaks in the first person as Eleanor", all.every((t) => !firstPerson.test(t)), all.find((t) => firstPerson.test(t)));

const withoutJune = memories.filter((m) => m.contributor.name !== "June Abernathy");
const october = respond("Tell me about swimming in the sea in October", memorial, withoutJune);
check("Withdrawn memories are no longer retrievable", !october.points.some((p) => p.source.contributor.name === "June Abernathy"));

// ── 3. Limbic System Simulator ──────────────────────────────────────────────
console.log("\nLimbic System Simulator");
const limbicSource = readFileSync(join(root, "lib/limbic/simulator.ts"), "utf8");
check("Simulator has no runtime imports (cannot reach private capsules)", !/^import /m.test(limbicSource));
const joyful = readAffect("She laughed and danced at the wedding, so happy.");
const grieving = readAffect("The funeral was quiet. We cried; she was gone and we were alone.");
check("Joyful memory reads as joy", joyful.joy > joyful.sorrow && joyful.intensity > 0);
check("Grieving memory reads as sorrow", grieving.sorrow > grieving.joy);
check(
  "Same text always gives the same reading",
  JSON.stringify(readAffect("A kind, gentle walk by the sea")) === JSON.stringify(readAffect("A kind, gentle walk by the sea")),
);
const bounded = [joyful, grieving, readAffect("")].every((a) => AFFECTS.every((k) => a[k] >= 0 && a[k] <= 1) && a.intensity >= 0 && a.intensity <= 1);
check("All affect values stay within 0–1", bounded);
check("The heart is silent with nothing to remember", heartRate(readAffect(""), vitalityFor(0, 0)) === 0);
check("Presence grows with memories and the people who share them", vitalityFor(10, 4) > vitalityFor(2, 1) && vitalityFor(200, 50) <= 1);
check("Disclosure says it does not feel and is not them", /does not feel/i.test(LIMBIC_DISCLOSURE) && /not them/i.test(LIMBIC_DISCLOSURE));
for (const page of ["components/landing/living.tsx", "app/begin/page.tsx", "app/app/page.tsx", "app/app/conversations/page.tsx"]) {
  check(`${page} shows the simulator disclosure`, readFileSync(join(root, page), "utf8").includes("LIMBIC_DISCLOSURE"));
}

// ── 4. No voice-overs ───────────────────────────────────────────────────────
console.log("\nNo voice-overs");
const speaking = files.filter((f) => /speechSynthesis|SpeechSynthesisUtterance|new Audio\(|<audio/.test(readFileSync(f, "utf8")));
check("Nothing generates or plays speech", speaking.length === 0, speaking.map((f) => relative(root, f)).join(", "));

console.log(failures === 0 ? "\nAll checks passed.\n" : `\n${failures} check(s) failed.\n`);
process.exit(failures === 0 ? 0 : 1);
