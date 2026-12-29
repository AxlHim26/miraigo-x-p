import { kanjiCatalog, type KanjiLevel, type KanjiRow } from "@/features/kanji/data/catalog";
import {
  createRoadmapDays,
  deriveCurrentDay,
  type KanjiRoadmapLevel,
  kanjiRoadmapLevels,
} from "@/features/web/kanji/kanji-roadmap";

export const KANJI_PER_LESSON = 2;

const sortedGlyphs = (level: KanjiLevel) =>
  [...kanjiCatalog[level]]
    .sort((first, second) => first[4] - second[4] || first[0].localeCompare(second[0], "ja"))
    .map(([glyph]) => glyph);

function populateLevel(level: KanjiRoadmapLevel): KanjiRoadmapLevel {
  const characters = sortedGlyphs(level.level);
  const days = createRoadmapDays(level.id, level.level, characters);
  return {
    ...level,
    kanjiCount: characters.length,
    totalDays: days.length,
    currentDay: deriveCurrentDay(days.length, level.progress),
    days,
  };
}

const [firstLevel, ...moreLevels] = kanjiRoadmapLevels;
export const kanjiRoadmap: [KanjiRoadmapLevel, ...KanjiRoadmapLevel[]] = [
  populateLevel(firstLevel),
  ...moreLevels.map(populateLevel),
];

export type KanjiInfo = {
  glyph: string;
  meaning: string;
  shortMeaning: string;
  on: string;
  kun: string;
  strokes: number;
  sino: string;
};

const toInfo = ([glyph, meaning, on, kun, strokes, , sino]: KanjiRow): KanjiInfo => ({
  glyph,
  meaning,
  shortMeaning: meaning.split(/[,;]/)[0]!.trim(),
  on: on.replaceAll("、", ", "),
  kun: kun.replaceAll("、", ", "),
  strokes,
  sino: sino.replaceAll("、", ", "),
});

const infoCache = new Map<KanjiLevel, Map<string, KanjiInfo>>();
const levelInfo = (level: KanjiLevel) => {
  let map = infoCache.get(level);
  if (!map) {
    map = new Map(kanjiCatalog[level].map((row) => [row[0], toInfo(row)]));
    infoCache.set(level, map);
  }
  return map;
};

export type KanjiLesson = { index: number; kanji: KanjiInfo[] };

export type KanjiStage = {
  level: KanjiRoadmapLevel;
  stage: number;
  totalStages: number;
  kanji: KanjiInfo[];
  lessons: KanjiLesson[];
  firstIndex: number;
};

export function getStage(levelId?: string, stageParam?: string | number): KanjiStage | null {
  const level = kanjiRoadmap.find((item) => item.id === levelId?.toLowerCase());
  const stage = Number(stageParam);
  const day = level?.days.find((item) => item.day === stage);
  if (!level || !day) return null;

  const infos = levelInfo(level.level);
  const kanji = day.kanji.map((glyph) => infos.get(glyph)).filter((item): item is KanjiInfo => Boolean(item));
  const lessons: KanjiLesson[] = [];
  for (let start = 0; start < kanji.length; start += KANJI_PER_LESSON) {
    lessons.push({ index: lessons.length + 1, kanji: kanji.slice(start, start + KANJI_PER_LESSON) });
  }

  return {
    level,
    stage,
    totalStages: level.days.length,
    kanji,
    lessons,
    firstIndex: (stage - 1) * kanji.length + 1,
  };
}

export const lessonKey = (levelId: string, stage: number, lesson: number) => `${levelId}-${stage}-${lesson}`;
export const stageKey = (levelId: string, stage: number) => `${levelId}-${stage}`;

export type QuizQuestion = {
  id: string;
  kind: "meaning" | "sino";
  prompt: string;
  kanji: KanjiInfo;
  options: string[];
  answer: string;
};

const shuffle = <T,>(items: T[]) => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap]!, copy[index]!];
  }
  return copy;
};

const pickOptions = (answer: string, pool: string[]) => {
  const distractors = shuffle([...new Set(pool)].filter((item) => item && item !== answer)).slice(0, 3);
  return shuffle([answer, ...distractors]);
};

/**
 * Lessons ask the meaning and the Sino-Vietnamese reading of every kanji; the stage practice
 * asks the meaning of each of its kanji. Distractors come from the whole level.
 */
export function buildQuiz(stage: KanjiStage, lesson?: KanjiLesson): QuizQuestion[] {
  const pool = [...levelInfo(stage.level.level).values()];
  const meanings = pool.map((item) => item.shortMeaning);
  const sinos = pool.map((item) => item.sino.split(",")[0]!.trim());
  const targets = lesson ? lesson.kanji : stage.kanji;

  const questions = targets.flatMap((kanji) => {
    const meaning: QuizQuestion = {
      id: `${kanji.glyph}-meaning`,
      kind: "meaning",
      prompt: "Chọn nghĩa đúng của Hán tự sau.",
      kanji,
      answer: kanji.shortMeaning,
      options: pickOptions(kanji.shortMeaning, meanings),
    };
    if (!lesson) return [meaning];
    const sino = kanji.sino.split(",")[0]!.trim();
    const sinoQuestion: QuizQuestion = {
      id: `${kanji.glyph}-sino`,
      kind: "sino",
      prompt: "Chọn âm Hán Việt đúng của Hán tự sau.",
      kanji,
      answer: sino,
      options: pickOptions(sino, sinos),
    };
    return [meaning, sinoQuestion];
  });

  return lesson ? questions : shuffle(questions);
}

export const formatDuration = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export function kanjiInfo(glyph: string): (KanjiInfo & { level: KanjiLevel }) | undefined {
  for (const level of ["N5", "N4", "N3", "N2", "N1"] as const) {
    const info = levelInfo(level).get(glyph);
    if (info) return { ...info, level };
  }
  return undefined;
}

export const levelKanji = (level: KanjiLevel) => [...levelInfo(level).values()];
