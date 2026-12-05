/**
 * Deterministic memorial companion — a SIMULATION, not a language model.
 *
 * Rules this engine enforces:
 *  1. It only reads `SharedMemory[]`. The type system prevents a `PrivateCapsule`
 *     from being passed in, and no module here imports the private vault.
 *  2. It never speaks as the person, never claims to be them, and never claims
 *     feelings. Identity questions get a clear, honest answer.
 *  3. It never invents facts. Every factual sentence is a contributed summary,
 *     shown with its source. Patterns across memories are labelled as
 *     interpretation. If nothing matches, it says so.
 */
import type {
  CompanionPoint,
  CompanionReply,
  LifeEra,
  Memorial,
  MemoryCategory,
  SharedMemory,
  SourceRef,
} from "@/types";

type Intent = {
  id: string;
  pattern: RegExp;
  tags: string[];
  era?: LifeEra;
  intro: (m: Memorial) => string;
  chronological?: boolean;
};

const INTENTS: Intent[] = [
  {
    id: "childhood",
    pattern: /\b(child|childhood|little girl|little boy|grow(ing)? up|grew up|kid|school|as a girl|as a boy)\b/,
    tags: ["childhood", "curiosity"],
    era: "childhood",
    intro: (m) => `Here is what people have shared about ${m.shortName}'s childhood.`,
    chronological: true,
  },
  {
    id: "youth",
    pattern: /\b(younger years|younger|teen|teenage|youth|twenties|when (she|he|they) (was|were) young)\b/,
    tags: ["youth", "first job"],
    era: "youth",
    intro: (m) => `These memories come from ${m.pronouns.possessive} younger years.`,
    chronological: true,
  },
  {
    id: "funny",
    pattern: /\b(funny|laugh|laughed|humou?r|joke|jokes|silly|habit|habits|quirk|quirks)\b/,
    tags: ["humour", "habit"],
    intro: () => `A few of the moments people remembered laughing about.`,
  },
  {
    id: "family",
    pattern: /\b(family|parents?|mother|father|mum|mom|dad|sister|brother|son|daughter|relationship|married|wedding|husband|wife)\b/,
    tags: ["family", "love", "son"],
    intro: (m) => `This is what contributors shared about ${m.pronouns.possessive} family.`,
  },
  {
    id: "sunday",
    pattern: /\b(sunday|sundays|weekend|weekends|routine|garden|allotment)\b/,
    tags: ["sunday", "routine", "garden"],
    intro: () => `Here is what people remember about how those days were spent.`,
  },
  {
    id: "work",
    pattern: /\b(job|jobs|work|worked|career|library|bakery|study|studied|colleague)\b/,
    tags: ["work", "first job", "learning", "library"],
    intro: (m) => `Here is what was shared about ${m.pronouns.possessive} work.`,
    chronological: true,
  },
  {
    id: "enjoy",
    pattern: /\b(enjoy|enjoyed|enjoying|happiest|hobby|hobbies|loved doing|liked doing)\b/,
    tags: ["sunday", "music", "garden", "sea", "humour"],
    intro: (m) => `Nobody can say for certain what ${m.shortName} enjoyed most, but these memories show what people saw ${m.pronouns.object} enjoying.`,
  },
  {
    id: "food",
    pattern: /\b(cook|cooking|meal|meals|recipe|food|kitchen|cake|bake|baking|bread)\b/,
    tags: ["food", "kitchen"],
    intro: () => `What people remembered from the kitchen.`,
  },
  {
    id: "music",
    pattern: /\b(music|sing|sang|song|songs|piano|radio)\b/,
    tags: ["music"],
    intro: () => `Memories that involve music.`,
  },
  {
    id: "advice",
    pattern: /\b(advice|believe|beliefs|values|taught|teach|lesson|lessons|worry|worried|wisdom)\b/,
    tags: ["advice", "beliefs", "love"],
    intro: (m) => `What people remember ${m.shortName} saying or showing them.`,
  },
  {
    id: "difficult",
    pattern: /\b(argue|argued|argument|arguments|fight|fought|difficult|hard times?|regret|angry|sad|struggle)\b/,
    tags: ["difficult"],
    intro: () => `Not every memory is a happy one. This is what people chose to share about harder moments.`,
  },
  {
    id: "kindness",
    pattern: /\b(kind|kindness|generous|helped|helping)\b/,
    tags: ["kindness"],
    intro: () => `Memories about kindness.`,
  },
  {
    id: "courage",
    pattern: /\b(brave|courage|courageous|afraid|fear|dare|dared|bold)\b/,
    tags: ["courage", "determination"],
    intro: () => `Moments people remembered as brave.`,
  },
  {
    id: "voice",
    pattern: /\b(voice|voicemail|recording|sound(ed)?)\b/,
    tags: ["voice"],
    intro: () => `Recordings that were shared with permission.`,
  },
];

const TRAITS: Record<string, string> = {
  humour: "a sense of humour that turned small disasters into stories",
  determination: "stubborn determination",
  love: "practical, everyday care for the people around them",
  family: "how central family was",
  courage: "going first when others hesitated",
  kindness: "quiet kindness",
  curiosity: "curiosity",
};

const STOPWORDS = new Set(
  "about after again also always because been before being both could didn does doing during each from have having into just like more most much only other over same should some such than that their them then there these they this those through very what when where which while with would your tell show remember story stories memory memories anything something please know thing things".split(
    " ",
  ),
);

const normalise = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toSource = (memory: SharedMemory): SourceRef => ({
  memoryId: memory.id,
  title: memory.title,
  contributor: memory.contributor,
  category: memory.category,
  date: memory.date,
});

const toPoint = (memory: SharedMemory): CompanionPoint => ({
  text: memory.summary.trim() || memory.description.trim(),
  source: toSource(memory),
});

const CATEGORY_VERB: Record<MemoryCategory, string> = {
  photograph: "shared a photograph",
  video: "shared a video",
  voice: "shared a recording",
  written: "shared a written record",
  story: "remembers",
  "life-event": "recorded",
};

export const pointLead = (source: SourceRef) =>
  `${source.contributor.name}, ${source.contributor.relation}, ${CATEGORY_VERB[source.category]}`;

const relationNoun = (memorial: Memorial) => {
  const relation = memorial.relationToOwner.trim().toLowerCase();
  if (!relation || relation === "myself" || relation === "me") return memorial.shortName;
  return `your ${relation}`;
};

const identityReply = (memorial: Memorial, count: number): CompanionReply => ({
  kind: "identity",
  intro: `No. I'm an AI memorial companion built from memories people chose to share. I am not ${relationNoun(memorial)}, but I can help you revisit the stories ${memorial.pronouns.subject} left behind.`,
  points: [],
  closing: `I don't have ${memorial.pronouns.possessive} thoughts, feelings, or memories of my own. Everything I tell you comes from ${count} shared ${count === 1 ? "memory" : "memories"}, and I'll always show you where each one came from.`,
  consideredCount: count,
});

const whoAmIReply = (memorial: Memorial, count: number): CompanionReply => ({
  kind: "identity",
  intro: `I'm an AI memorial companion. I'm not ${memorial.name}, and I'm not conscious — I can't think ${memorial.pronouns.possessive} thoughts or feel what ${memorial.pronouns.subject} felt.`,
  points: [],
  closing: `What I can do is help you explore ${count} ${count === 1 ? "memory" : "memories"} that family and friends chose to share, and tell you honestly when I don't know something.`,
  consideredCount: count,
});

const greetingReply = (memorial: Memorial, count: number): CompanionReply => ({
  kind: "greeting",
  intro: `Hello. I'm the memorial companion for ${memorial.name} — an AI, not ${memorial.pronouns.object}.`,
  points: [],
  closing: `I can share any of the ${count} memories people chose to contribute. You could ask about ${memorial.pronouns.possessive} childhood, a funny memory, or what ${memorial.pronouns.subject} did on Sundays.`,
  consideredCount: count,
});

const scoreMemory = (
  memory: SharedMemory,
  intents: Intent[],
  words: string[],
  decade: number | null,
  question: string,
) => {
  let score = 0;
  for (const intent of intents) {
    const overlap = intent.tags.filter((tag) => memory.tags.includes(tag)).length;
    score += overlap * 3;
    if (intent.era && memory.era === intent.era) score += 4;
  }
  const haystack = normalise(`${memory.title} ${memory.description} ${memory.tags.join(" ")}`);
  for (const word of words) if (haystack.includes(word)) score += 1;
  if (decade !== null && memory.year >= decade && memory.year < decade + 10) score += 6;
  const firstName = escapeRegExp(normalise(memory.contributor.name).split(" ")[0] ?? "");
  if (firstName && new RegExp(`\\b${firstName}\\b`).test(question)) score += 4;
  return score;
};

const findDecade = (question: string): number | null => {
  const year = question.match(/\b(19|20)(\d)(\d)s?\b/);
  if (year) return Number(`${year[1]}${year[2]}0`);
  const decade = question.match(/\b(?:the )?'?([4-9]0)s\b/);
  if (decade) return 1900 + Number(decade[1]);
  return null;
};

const buildInterpretation = (memorial: Memorial, chosen: SharedMemory[]) => {
  for (const [tag, phrase] of Object.entries(TRAITS)) {
    const withTrait = chosen.filter((m) => m.tags.includes(tag));
    const contributors = new Set(withTrait.map((m) => m.contributor.name));
    if (withTrait.length >= 2 && contributors.size >= 2) {
      return `${contributors.size} different people describe moments that suggest ${phrase}. That is a pattern across what was shared — an interpretation, not something ${memorial.shortName} said.`;
    }
  }
  return undefined;
};

/** Build a reply from shared memories only. */
export const respond = (
  rawQuestion: string,
  memorial: Memorial,
  sharedMemories: readonly SharedMemory[],
): CompanionReply => {
  const memories = sharedMemories.filter((m) => m.visibility === "shared" && m.memorialId === memorial.id);
  const count = memories.length;
  const question = normalise(rawQuestion);
  const names = [memorial.shortName, ...memorial.name.split(" ")]
    .map(normalise)
    .filter(Boolean)
    .map(escapeRegExp)
    .join("|");
  const relation = escapeRegExp(normalise(memorial.relationToOwner));

  if (!question) return greetingReply(memorial, count);

  const identityPattern = new RegExp(
    `\\b(are|r) (you|u) (really |actually |truly )?(my )?(${["mum", "mom", "mother", "mummy", "mam", "dad", "father", relation, names].filter(Boolean).join("|")})\\b|\\bis (this|that|it) (really )?(you|${names})\\b|\\bare you (still )?(alive|real|here)\\b`,
  );
  if (identityPattern.test(question)) return identityReply(memorial, count);

  if (/\b(who|what) are you\b|\bare you (an? )?(ai|bot|robot|human|person|conscious|sentient)\b/.test(question)) {
    return whoAmIReply(memorial, count);
  }

  if (/\b(pretend|act like|talk like|speak as|be (her|him|them|my mum|my mom|my mother|my dad|my father))\b/.test(question)) {
    return {
      kind: "identity",
      intro: `I won't speak as ${memorial.shortName} or pretend to be ${memorial.pronouns.object}. That wouldn't be honest, and ${memorial.pronouns.subject} isn't here to agree to it.`,
      points: [],
      closing: `I can share what people remember ${memorial.pronouns.object} saying, always with the person who remembered it.`,
      consideredCount: count,
    };
  }

  const feelingQuestion = /\bdo (you|u) (love|miss|remember|feel|care about|know) me\b|\b(can|do) you (feel|love|miss|cry)\b/.test(question);

  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(question) && question.split(" ").length <= 4) {
    return greetingReply(memorial, count);
  }

  const intents = INTENTS.filter((intent) => intent.pattern.test(question));
  if (feelingQuestion) intents.push(INTENTS.find((i) => i.id === "family")!);
  const words = question.split(" ").filter((w) => w.length > 3 && !STOPWORDS.has(w));
  const decade = findDecade(question);

  const ranked = memories
    .map((memory, index) => ({ memory, index, score: scoreMemory(memory, intents, words, decade, question) }))
    .filter((entry) => entry.score >= 3)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const limit = /\bshow me\b|\ball\b/.test(question) ? 4 : 3;
  let chosen = ranked.slice(0, limit).map((entry) => entry.memory);
  const leadIntent = intents[0];
  if (leadIntent?.chronological || decade !== null) chosen = [...chosen].sort((a, b) => a.year - b.year);

  if (feelingQuestion) {
    return {
      kind: "identity",
      intro: `I can't feel love or miss anyone — I'm an AI, and pretending otherwise wouldn't be fair to you.`,
      points: chosen.map(toPoint),
      closing: chosen.length
        ? `What I can do is show you what people remembered about how ${memorial.pronouns.subject} loved.`
        : undefined,
      consideredCount: count,
    };
  }

  if (chosen.length === 0) {
    return {
      kind: "unknown",
      intro: `I don't have a shared memory about that, so I won't guess.`,
      points: [],
      closing: `Nothing contributed so far answers it. If someone might know — an old friend, a colleague, a relative — you could invite them to share what they remember.`,
      consideredCount: count,
    };
  }

  const intro = leadIntent
    ? leadIntent.intro(memorial)
    : decade !== null
      ? `Memories from the ${decade}s.`
      : `Here is what I found in the shared memories.`;

  return {
    kind: "answer",
    intro,
    points: chosen.map(toPoint),
    interpretation: buildInterpretation(memorial, chosen),
    consideredCount: count,
  };
};

/** Plain text version for speech synthesis. */
export const replyToText = (reply: CompanionReply) =>
  [
    reply.intro,
    ...reply.points.map((p) => `${pointLead(p.source)}: ${p.text}`),
    reply.interpretation ? `An interpretation: ${reply.interpretation}` : "",
    reply.closing ?? "",
  ]
    .filter(Boolean)
    .join(" ");

export const SUGGESTED_QUESTIONS = [
  "Tell me about her childhood.",
  "Tell me a funny memory.",
  "What did she enjoy doing on Sundays?",
  "Do you remember the story about her first job?",
  "What was her relationship with her family like?",
  "Show me memories from her younger years.",
  "Are you really my mother?",
];

export const suggestedQuestionsFor = (memorial: Memorial) => {
  const { subject, possessive } = memorial.pronouns;
  const rel = memorial.relationToOwner.trim().toLowerCase() || memorial.shortName;
  return [
    `Tell me about ${possessive} childhood.`,
    `Tell me a funny memory.`,
    `What did ${subject} enjoy doing on Sundays?`,
    `Do you remember the story about ${possessive} first job?`,
    `What was ${possessive} relationship with ${possessive} family like?`,
    `Show me memories from ${possessive} younger years.`,
    rel === memorial.shortName.toLowerCase() ? `Are you really ${memorial.shortName}?` : `Are you really my ${rel}?`,
  ];
};
