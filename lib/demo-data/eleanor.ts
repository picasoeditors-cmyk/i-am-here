/**
 * Fictional demo content. Eleanor Hart, her family, and everyone who remembers
 * her are invented for this prototype. No real person's memories, images, or
 * recordings are included.
 */
import type {
  ConsentEvent,
  Invitation,
  Memorial,
  PrivateCapsule,
  SharedMemory,
  VoiceRecording,
} from "@/types";

export const DEMO_MEMORIAL_ID = "mem_eleanor";
export const DEMO_INVITE_TOKEN = "june-saltmere-1973";
export const DEMO_FRESH_TOKEN = "an-old-friend";

const DAY = 86_400_000;
const iso = (now: number, daysAgo: number) => new Date(now - daysAgo * DAY).toISOString();

export const seedMemorial = (now: number): Memorial => ({
  id: DEMO_MEMORIAL_ID,
  kind: "remembrance",
  name: "Eleanor Hart",
  shortName: "Eleanor",
  relationToOwner: "mother",
  pronouns: { subject: "she", object: "her", possessive: "her" },
  born: "1957",
  died: "2024",
  birthplace: "Saltmere, a small harbour town",
  intro:
    "Librarian, terrible baker, first into the sea every October. Remembered by her son Daniel, her mother Margaret, her sister Ruth, and the friends who knew her before any of us did.",
  ownerName: "Daniel Hart",
  plateSeed: 7,
  createdAt: iso(now, 41),
});

type MemorySeed = Omit<SharedMemory, "memorialId" | "visibility" | "createdAt" | "consent"> & {
  daysAgo: number;
  basis?: SharedMemory["consent"]["basis"];
};

const memorySeeds: MemorySeed[] = [
  {
    id: "m_bicycle",
    title: "The red bicycle",
    description:
      "She was nine and refused every offer of help. She fell eleven times on the harbour road and counted each one out loud, as if it were a score she was proud of.",
    summary:
      "At nine she taught herself to ride a red bicycle on the harbour road, refused all help, fell eleven times and counted every fall out loud like a score.",
    category: "photograph",
    date: "Summer 1966",
    year: 1966,
    era: "childhood",
    tags: ["childhood", "determination", "humour", "family"],
    contributor: { name: "Margaret Hart", relation: "her mother" },
    source: "Photograph from the family album, with Margaret's recollection",
    plateSeed: 3,
    daysAgo: 38,
  },
  {
    id: "m_why",
    title: "Always asking why",
    description:
      "As a little girl she asked why the sea was salty so often that her grandfather started inventing a new answer every morning. Her favourite was that the fish had been crying about the weather.",
    summary:
      "As a small child she asked why the sea was salty so often that her grandfather invented a new answer every morning; her favourite was that the fish were crying about the weather.",
    category: "story",
    date: "Early 1960s",
    year: 1962,
    era: "childhood",
    tags: ["childhood", "curiosity", "family", "humour"],
    contributor: { name: "Margaret Hart", relation: "her mother" },
    source: "Recollection recorded during a family visit",
    plateSeed: 11,
    daysAgo: 37,
  },
  {
    id: "m_piano",
    title: "The argument about the piano",
    description:
      "At fifteen she quit piano after a long argument with our father. She said she'd never touch it again. At fifty-two she quietly booked lessons and told no one until she could play the whole of the piece she'd abandoned.",
    summary:
      "At fifteen she quit piano after an argument with her father; at fifty-two she secretly took lessons again and only told people once she could play the piece she had abandoned.",
    category: "story",
    date: "1972 and 2009",
    year: 1972,
    era: "youth",
    tags: ["difficult", "family", "music", "determination", "youth"],
    contributor: { name: "Ruth Hart", relation: "her sister" },
    source: "Written recollection",
    plateSeed: 19,
    daysAgo: 30,
  },
  {
    id: "m_october",
    title: "Into the sea every October",
    description:
      "Every October we dared each other into the sea at Saltmere. It was always freezing and she always went first, shrieking, then stood there pretending it was warm so the rest of us would follow.",
    summary:
      "Every October she and her friends dared each other into the freezing sea at Saltmere; she always went in first and pretended it was warm so the others would follow.",
    category: "story",
    date: "October 1973",
    year: 1973,
    era: "youth",
    tags: ["youth", "courage", "friendship", "humour", "sea"],
    contributor: { name: "June Abernathy", relation: "her childhood friend" },
    source: "Shared through a private invitation link",
    plateSeed: 23,
    daysAgo: 21,
    basis: "contributor-shared",
    inviteToken: DEMO_INVITE_TOKEN,
  },
  {
    id: "m_lemon",
    title: "The lemon cake that never rose",
    description:
      "She made the same lemon cake for my birthday for twenty years. It never once rose. She served it every year with a straight face and called it 'a lemon tart, obviously'.",
    summary:
      "For twenty years she baked the same lemon cake for June's birthday; it never rose, and she served it each time with a straight face, calling it a lemon tart.",
    category: "story",
    date: "1975 – 1995",
    year: 1975,
    era: "adulthood",
    tags: ["humour", "food", "kitchen", "friendship"],
    contributor: { name: "June Abernathy", relation: "her childhood friend" },
    source: "Shared through a private invitation link",
    plateSeed: 29,
    daysAgo: 21,
    basis: "contributor-shared",
    inviteToken: DEMO_INVITE_TOKEN,
  },
  {
    id: "m_bakery",
    title: "First job at Hallam's Bakery",
    description:
      "Her first real job, at seventeen. Four o'clock starts. In a letter to me she wrote that the smell of the bread was the only thing that made the hour forgivable.",
    summary:
      "Her first job, at seventeen, was at Hallam's Bakery with 4 a.m. starts; in a letter to Ruth she wrote that the smell of bread was the only thing that made the hour forgivable.",
    category: "life-event",
    date: "1974",
    year: 1974,
    era: "youth",
    tags: ["work", "first job", "youth", "food"],
    contributor: { name: "Ruth Hart", relation: "her sister" },
    source: "Letter from Eleanor to Ruth, 1974",
    plateSeed: 31,
    daysAgo: 29,
  },
  {
    id: "m_wedding",
    title: "A wedding in the rain",
    description:
      "It rained all day. Every photograph has someone holding an umbrella over her and every photograph has her laughing.",
    summary:
      "On her wedding day in 1984 it rained all day, and in every photograph someone holds an umbrella over her while she is laughing.",
    category: "photograph",
    date: "June 1984",
    year: 1984,
    era: "adulthood",
    tags: ["family", "life event", "humour", "love"],
    contributor: { name: "Margaret Hart", relation: "her mother" },
    source: "Wedding album",
    plateSeed: 37,
    daysAgo: 36,
  },
  {
    id: "m_daniel_born",
    title: "Daniel is born",
    description:
      "She phoned me from the hospital and the first thing she said wasn't his weight or his name. It was: 'Mum, he frowns exactly like Dad.'",
    summary:
      "When her son Daniel was born in 1988, the first thing she told her mother on the phone was that he frowned exactly like her father.",
    category: "life-event",
    date: "March 1988",
    year: 1988,
    era: "adulthood",
    tags: ["family", "love", "life event", "son"],
    contributor: { name: "Margaret Hart", relation: "her mother" },
    source: "Recollection recorded during a family visit",
    plateSeed: 41,
    daysAgo: 36,
  },
  {
    id: "m_radio",
    title: "The kitchen radio",
    description:
      "She sang along to the radio while she cooked and got the words wrong on purpose. If I corrected her, she'd sing the wrong words louder.",
    summary:
      "She sang along to the kitchen radio while cooking and deliberately got the words wrong; when Daniel corrected her she sang the wrong words louder.",
    category: "story",
    date: "1990s",
    year: 1995,
    era: "adulthood",
    tags: ["humour", "music", "kitchen", "family", "habit"],
    contributor: { name: "Daniel Hart", relation: "her son" },
    source: "Daniel's own memory",
    plateSeed: 43,
    daysAgo: 40,
    basis: "owner-upload",
  },
  {
    id: "m_sundays",
    title: "Sundays at the allotment",
    description:
      "Every Sunday morning, rain or not, the allotment. A flask of tea far too sweet, a radio on the shed shelf, and a running conversation with the runner beans, which she said grew faster if you were polite to them.",
    summary:
      "Every Sunday morning she went to her allotment with a flask of very sweet tea and a radio, and talked to the runner beans because she claimed they grew faster if you were polite.",
    category: "story",
    date: "1996 – 2023",
    year: 1996,
    era: "later",
    tags: ["sunday", "garden", "habit", "humour", "routine"],
    contributor: { name: "Daniel Hart", relation: "her son" },
    source: "Daniel's own memory",
    plateSeed: 47,
    daysAgo: 40,
    basis: "owner-upload",
  },
  {
    id: "m_diary_1999",
    title: "Back to study at forty-two",
    description:
      "Diary entry, September 1999, shared by the family: she writes about enrolling in a library science course and being the oldest person in the room by twenty years — and deciding that was 'their problem, not mine'.",
    summary:
      "In a 1999 diary entry she wrote about starting a library science course at forty-two, being the oldest in the room by twenty years, and deciding that was the others' problem, not hers.",
    category: "written",
    date: "September 1999",
    year: 1999,
    era: "later",
    tags: ["learning", "work", "courage", "determination"],
    contributor: { name: "Daniel Hart", relation: "her son" },
    source: "Her diary, shared by the family",
    plateSeed: 53,
    daysAgo: 39,
    basis: "estate-authorised",
  },
  {
    id: "m_glasses",
    title: "The drawer of reading glasses",
    description:
      "At the Saltmere library she kept a drawer of spare reading glasses for anyone who'd forgotten theirs. Nobody asked her to. She replaced the ones that walked out the door with her own money.",
    summary:
      "At the Saltmere library she kept a drawer of spare reading glasses for visitors who forgot theirs, and quietly replaced lost pairs with her own money.",
    category: "story",
    date: "2001 – 2019",
    year: 2001,
    era: "later",
    tags: ["kindness", "work", "habit", "library"],
    contributor: { name: "Samuel Brandt", relation: "her colleague at the library" },
    source: "Shared through a private invitation link",
    plateSeed: 59,
    daysAgo: 18,
    basis: "contributor-shared",
    inviteToken: "samuel-library-2001",
  },
  {
    id: "m_birthday_video",
    title: "The trick candle",
    description:
      "Birthday video, 2011. Someone slipped a trick candle onto her cake. She tried to blow it out nine times and laughed until she had to sit on the kitchen floor.",
    summary:
      "In a 2011 birthday video she tries nine times to blow out a trick candle and laughs until she has to sit down on the kitchen floor.",
    category: "video",
    date: "May 2011",
    year: 2011,
    era: "later",
    tags: ["humour", "family", "birthday", "kitchen"],
    contributor: { name: "Daniel Hart", relation: "her son" },
    source: "Home video, 2 min 40 s",
    plateSeed: 61,
    daysAgo: 39,
    basis: "owner-upload",
  },
  {
    id: "m_worry",
    title: "What she said about worry",
    description:
      "When I was anxious before exams she told me that worry is just love with nowhere to go, and that the trick is to give it somewhere to go. Then she'd hand me a job, usually peeling potatoes.",
    summary:
      "When Daniel was anxious she told him worry is just love with nowhere to go and that the trick is to give it somewhere to go — then usually handed him potatoes to peel.",
    category: "story",
    date: "2005",
    year: 2005,
    era: "later",
    tags: ["advice", "love", "family", "beliefs", "son"],
    contributor: { name: "Daniel Hart", relation: "her son" },
    source: "Daniel's own memory",
    plateSeed: 67,
    daysAgo: 40,
    basis: "owner-upload",
  },
  {
    id: "m_voicemail",
    title: "Voicemail: “Ring me when you land”",
    description:
      "A fourteen-second voicemail from 2019. She asks me to ring when I land, reminds me to eat something that isn't from an airport, and hangs up before saying goodbye, as always.",
    summary:
      "A 2019 voicemail in which she asks Daniel to ring when he lands, tells him to eat something not from an airport, and hangs up before saying goodbye, as she always did.",
    category: "voice",
    date: "April 2019",
    year: 2019,
    era: "later",
    tags: ["voice", "love", "family", "habit", "son"],
    contributor: { name: "Daniel Hart", relation: "her son" },
    source: "Voicemail saved on Daniel's phone",
    plateSeed: 71,
    daysAgo: 40,
    basis: "owner-upload",
  },
];

export const seedMemories = (now: number): SharedMemory[] =>
  memorySeeds.map(({ daysAgo, basis, ...memory }) => ({
    ...memory,
    memorialId: DEMO_MEMORIAL_ID,
    visibility: "shared",
    createdAt: iso(now, daysAgo),
    consent: {
      grantedBy: basis === "owner-upload" || basis === "estate-authorised" ? "Daniel Hart" : memory.contributor.name,
      grantedAt: iso(now, daysAgo),
      basis: basis ?? "contributor-shared",
    },
  }));

export const seedInvitations = (now: number): Invitation[] => [
  {
    token: DEMO_INVITE_TOKEN,
    memorialId: DEMO_MEMORIAL_ID,
    recipientName: "June Abernathy",
    recipientNote: "Mum's best friend from Saltmere, since primary school.",
    createdAt: iso(now, 24),
    expiresAt: iso(now, -6),
    allowedTypes: ["written", "story", "photograph", "voice"],
    revoked: false,
    openedAt: iso(now, 22),
    sharedContributionCount: 2,
  },
  {
    token: "samuel-library-2001",
    memorialId: DEMO_MEMORIAL_ID,
    recipientName: "Samuel Brandt",
    recipientNote: "Worked with Mum at the library for eighteen years.",
    createdAt: iso(now, 20),
    expiresAt: iso(now, -10),
    allowedTypes: ["written", "story"],
    revoked: false,
    openedAt: iso(now, 19),
    sharedContributionCount: 1,
  },
  {
    token: DEMO_FRESH_TOKEN,
    memorialId: DEMO_MEMORIAL_ID,
    recipientName: "Aunt Rosalind",
    recipientNote: "Dad's sister. Knew Mum in the 1980s.",
    createdAt: iso(now, 2),
    expiresAt: iso(now, -28),
    allowedTypes: ["written", "story", "photograph", "voice", "video"],
    revoked: false,
    sharedContributionCount: 0,
  },
  {
    token: "peter-cousin-expired",
    memorialId: DEMO_MEMORIAL_ID,
    recipientName: "Cousin Peter",
    recipientNote: "Lives abroad. Link expired before he opened it.",
    createdAt: iso(now, 35),
    expiresAt: iso(now, 28),
    allowedTypes: ["written", "story"],
    revoked: false,
    sharedContributionCount: 0,
  },
];

export const seedRecordings = (now: number): VoiceRecording[] => [
  {
    id: "rec_voicemail",
    memorialId: DEMO_MEMORIAL_ID,
    title: "Ring me when you land",
    durationLabel: "0:14",
    recordedOn: "April 2019",
    source: "Voicemail saved on Daniel's phone",
    consent: "authorised",
    authorisedBy: `Daniel Hart, executor · ${new Date(now - 40 * DAY).toLocaleDateString("en-GB")}`,
    transcript:
      "Hello love, it's me. Ring me when you land. And eat something that isn't from an airport. Right. That's all.",
    contributor: { name: "Daniel Hart", relation: "her son" },
  },
  {
    id: "rec_reading",
    memorialId: DEMO_MEMORIAL_ID,
    title: "Reading aloud at the library",
    durationLabel: "3:52",
    recordedOn: "December 2016",
    source: "Library story-hour recording",
    consent: "authorised",
    authorisedBy: "Saltmere Library & Daniel Hart",
    transcript:
      "Once upon a time there was a lighthouse keeper who was afraid of the dark. Now, I know what you're thinking. Wrong job.",
    contributor: { name: "Samuel Brandt", relation: "her colleague at the library" },
  },
  {
    id: "rec_allotment",
    memorialId: DEMO_MEMORIAL_ID,
    title: "Notes from the allotment",
    durationLabel: "1:05",
    recordedOn: "July 2022",
    source: "Voice memo on her phone",
    consent: "pending",
    transcript:
      "Beans are up. Slugs are winning. Note to self, buy more string and stop naming the courgettes.",
    contributor: { name: "Daniel Hart", relation: "her son" },
  },
];

export const seedConsentLog = (now: number): ConsentEvent[] => [
  {
    id: "c1",
    memorialId: DEMO_MEMORIAL_ID,
    at: iso(now, 41),
    actor: "Daniel Hart",
    action: "Memorial created",
    detail: "Created as a remembrance memorial for Eleanor Hart.",
  },
  {
    id: "c2",
    memorialId: DEMO_MEMORIAL_ID,
    at: iso(now, 40),
    actor: "Daniel Hart",
    action: "Voice recording authorised",
    detail: "“Ring me when you land” authorised for playback as executor of the estate.",
  },
  {
    id: "c3",
    memorialId: DEMO_MEMORIAL_ID,
    at: iso(now, 24),
    actor: "Daniel Hart",
    action: "Invitation created",
    detail: "Private invitation link created for June Abernathy (expires in 30 days).",
  },
  {
    id: "c4",
    memorialId: DEMO_MEMORIAL_ID,
    at: iso(now, 21),
    actor: "June Abernathy",
    action: "Contribution shared",
    detail: "June chose to share 2 memories with the memorial archive.",
  },
  {
    id: "c5",
    memorialId: DEMO_MEMORIAL_ID,
    at: iso(now, 18),
    actor: "Samuel Brandt",
    action: "Contribution shared",
    detail: "Samuel chose to share 1 memory with the memorial archive.",
  },
  {
    id: "c6",
    memorialId: DEMO_MEMORIAL_ID,
    at: iso(now, 28),
    actor: "System",
    action: "Invitation expired",
    detail: "Link for Cousin Peter expired unopened and can no longer be used.",
  },
];

/** Lives only in the private vault. Never part of the shared archive. */
export const seedPrivateCapsules = (now: number): PrivateCapsule[] => [
  {
    id: "cap_pier",
    visibility: "private",
    token: DEMO_INVITE_TOKEN,
    memorialId: DEMO_MEMORIAL_ID,
    contributorName: "June Abernathy",
    title: "What she told me on the pier, 1981",
    body: "Some things she said to me were only meant for me. I'm writing this one down so it exists somewhere, but it stays between the two of us.",
    category: "written",
    date: "Autumn 1981",
    createdAt: iso(now, 21),
  },
];
