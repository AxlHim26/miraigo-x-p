import type { JlptExam } from "@/features/practice/services/jlpt-service";
import type { JlptExamDetail } from "@/features/practice/types/jlpt-schema";

/**
 * TEMPORARY preview data: shown only while the server has no published exams, so the
 * level → exam → skill flow and the answer screen can be reviewed. Answers on them are kept only in the page.
 * Delete this file and its uses in jlpt-level-web.tsx / jlpt-exam-web.tsx once real exams exist.
 */
type Part = { type: string; ja: string; minutes: number; questions: number };

const STRUCTURE: Record<string, Part[]> = {
  N5: [
    { type: "VOCABULARY", ja: "言語知識（文字・語彙）", minutes: 20, questions: 33 },
    { type: "GRAMMAR_READING", ja: "言語知識（文法）・読解", minutes: 40, questions: 32 },
    { type: "LISTENING", ja: "聴解", minutes: 30, questions: 24 },
  ],
  N4: [
    { type: "VOCABULARY", ja: "言語知識（文字・語彙）", minutes: 25, questions: 35 },
    { type: "GRAMMAR_READING", ja: "言語知識（文法）・読解", minutes: 55, questions: 35 },
    { type: "LISTENING", ja: "聴解", minutes: 35, questions: 28 },
  ],
  N3: [
    { type: "VOCABULARY", ja: "言語知識（文字・語彙）", minutes: 30, questions: 35 },
    { type: "GRAMMAR_READING", ja: "言語知識（文法）・読解", minutes: 70, questions: 39 },
    { type: "LISTENING", ja: "聴解", minutes: 40, questions: 28 },
  ],
  N2: [
    { type: "KNOWLEDGE_READING", ja: "言語知識（文字・語彙・文法）・読解", minutes: 105, questions: 60 },
    { type: "LISTENING", ja: "聴解", minutes: 50, questions: 32 },
  ],
  N1: [
    { type: "KNOWLEDGE_READING", ja: "言語知識（文字・語彙・文法）・読解", minutes: 110, questions: 71 },
    { type: "LISTENING", ja: "聴解", minutes: 55, questions: 37 },
  ],
};

const SESSIONS = [
  { year: 2025, month: 7 },
  { year: 2024, month: 12 },
  { year: 2024, month: 7 },
];

const LEVELS = ["N5", "N4", "N3", "N2", "N1"] as const;

export const MOCK_EXAMS: JlptExam[] = LEVELS.flatMap((level, levelIndex) =>
  SESSIONS.map((session, index) => ({
    id: 99_000 + levelIndex * 10 + index + 1,
    code: `MOCK-${level}-${session.year}${String(session.month).padStart(2, "0")}`,
    title: `Đề thi thử ${level} · Tháng ${session.month}/${session.year}`,
    level,
    examYear: session.year,
    examMonth: session.month,
    totalDurationMinutes: STRUCTURE[level]!.reduce((sum, part) => sum + part.minutes, 0),
  })),
);

export const isMockExamId = (id: number) => MOCK_EXAMS.some((exam) => exam.id === id);

type MockQuestion = { prompt: string; options: string[]; passageText?: string; audioUrl?: string; partNumber?: number };

const VOCAB: MockQuestion[] = [
  { prompt: "この本《ほん》は高《たか》いです。「高い」の読み方は？", options: ["たかい", "ひくい", "やすい", "おおきい"] },
  { prompt: "毎朝《まいあさ》 七時《しちじ》に おきます。", options: ["まいあさ", "まいにち", "まいばん", "けさ"] },
  { prompt: "えきの （　　） に ゆうびんきょくが あります。", options: ["まえ", "なか", "うえ", "した"] },
  { prompt: "雨《あめ》が ふっていますから、かさを （　　）。", options: ["もちます", "かぶります", "はきます", "きます"] },
  { prompt: "「しずかな」と いみが ちかい ものは どれですか。", options: ["うるさくない", "きれいな", "ひろい", "あかるい"] },
]
const GRAMMAR: MockQuestion[] = [
  { prompt: "この本《ほん》は ＿＿＿ です。", options: ["わたし", "わたしの", "わたしに", "わたしを"] },
  { prompt: "あした 学校《がっこう》 （　　） 行《い》きます。", options: ["へ", "を", "で", "が"] },
  { prompt: "テレビを （　　） ながら ごはんを たべます。", options: ["みる", "み", "みて", "みた"] },
  { prompt: "きのうは さむかった （　　）、まどを しめました。", options: ["ので", "のに", "けど", "でも"] },
]
const PASSAGES: { text: string; questions: MockQuestion[] }[] = [
  {
    text: "図書館《としょかん》からのお知《し》らせ\n\n図書館《としょかん》は、来週《らいしゅう》の月曜日《げつようび》から金曜日《きんようび》まで、本《ほん》の整理《せいり》のため、お休《やす》みします。その間《あいだ》、本《ほん》を借《か》りることも、返《かえ》すこともできません。",
    questions: [
      { prompt: "図書館《としょかん》はいつから休《やす》みますか。", options: ["今週《こんしゅう》の月曜日《げつようび》から", "来週《らいしゅう》の月曜日《げつようび》から", "今週《こんしゅう》の金曜日《きんようび》から", "来週《らいしゅう》の金曜日《きんようび》から"] },
      { prompt: "お休《やす》みの間《あいだ》、できないことは何《なん》ですか。", options: ["本《ほん》を読《よ》むこと", "本《ほん》を借《か》りること", "図書館《としょかん》に入《はい》ること", "本《ほん》を買《か》うこと"] },
    ],
  },
  {
    text: "わたしは まいにち 七時《しちじ》に おきます。あさごはんを たべてから、電車《でんしゃ》で会社《かいしゃ》へ 行《い》きます。会社《かいしゃ》まで 三十分《さんじゅっぷん》 かかります。",
    questions: [
      { prompt: "この人《ひと》は なんで会社《かいしゃ》へ 行《い》きますか。", options: ["バス", "電車《でんしゃ》", "じてんしゃ", "あるいて"] },
    ],
  },
]
const LISTENING: MockQuestion[] = [
  { prompt: "女《おんな》の人《ひと》は これから 何《なに》を しますか。", options: ["でんわを かけます。", "へやを そうじします。", "かいものに いきます。", "りょうりを します。"] },
  { prompt: "男《おとこ》の人《ひと》は どこで ひるごはんを たべますか。", options: ["かいしゃで", "レストランで", "うちで", "こうえんで"] },
  { prompt: "ふたりは なんじに あいますか。", options: ["三時《さんじ》", "三時半《さんじはん》", "四時《よじ》", "四時半《よじはん》"] },
]
const SAMPLE_AUDIO = "https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3";

/** Split `count` questions into `groups` mondai of near-equal size: mondai number for question i. */
const mondai = (i: number, count: number, groups: number, offset = 0) => offset + Math.min(groups, Math.floor((i * groups) / Math.max(1, count)) + 1);

/** Sample questions for a part, cycled to the part's real question count and grouped into mondai (問題). */
function sampleQuestions(type: string, count: number): MockQuestion[] {
  if (type === "LISTENING") return Array.from({ length: count }, (_, i) => ({ ...LISTENING[i % LISTENING.length]!, audioUrl: SAMPLE_AUDIO, partNumber: mondai(i, count, 4) }));
  if (type === "VOCABULARY") return Array.from({ length: count }, (_, i) => ({ ...VOCAB[i % VOCAB.length]!, partNumber: mondai(i, count, 4) }));
  // Grammar first (3 mondai), then one mondai per reading passage.
  const reading = PASSAGES.flatMap((passage, p) => passage.questions.map((q) => ({ ...q, passageText: passage.text, partNumber: 4 + p })));
  const grammarCount = Math.max(0, count - reading.length);
  return [...Array.from({ length: grammarCount }, (_, i) => ({ ...GRAMMAR[i % GRAMMAR.length]!, partNumber: mondai(i, grammarCount, 3) })), ...reading].slice(0, count);
}

export function mockExamDetail(id: number): JlptExamDetail | null {
  const exam = MOCK_EXAMS.find((item) => item.id === id);
  if (!exam) return null;
  return {
    ...exam,
    sections: STRUCTURE[exam.level]!.map((part, index) => ({
      id: id * 10 + index + 1,
      sectionType: part.type,
      title: part.ja,
      sectionOrder: index + 1,
      durationMinutes: part.minutes,
      questions: sampleQuestions(part.type, part.questions).map((q, n) => ({
        id: id * 1000 + index * 100 + n + 1,
        partNumber: q.partNumber ?? null,
        questionNumber: n + 1,
        prompt: q.prompt,
        passageText: q.passageText ?? null,
        audioUrl: q.audioUrl ?? null,
        options: q.options.map((text, k) => ({ key: String(k + 1), text })),
      })),
    })),
  };
}
