import { useSyncExternalStore } from "react";
import { z } from "zod";

import { api } from "@/integrations/api/api-client";
import type { ApiEnvelope } from "@/shared/types/api";

import { readingLevelSchema, readingQuestionOptionSchema } from "./reading";

export const listeningTopics = [
  { id: "daily", label: "Đời sống" },
  { id: "shop", label: "Mua sắm" },
  { id: "school", label: "Trường học" },
  { id: "travel", label: "Du lịch" },
  { id: "work", label: "Công việc" },
  { id: "family", label: "Gia đình" },
] as const;

export type ListeningTopic = (typeof listeningTopics)[number]["id"];

export const listeningLengths = [
  { id: "short", label: "Ngắn", hint: "8–10 lượt lời" },
  { id: "medium", label: "Vừa", hint: "12–16 lượt lời" },
  { id: "long", label: "Dài", hint: "18–24 lượt lời" },
] as const;

export type ListeningLength = (typeof listeningLengths)[number]["id"];

export const listeningQuestionCounts = [3, 5, 7, 10] as const;

export const aiListeningLineSchema = z.object({
  speaker: z.enum(["A", "B"]),
  text: z.string().min(1),
  translationVi: z.string().min(1),
});

export const aiListeningQuestionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  options: z.array(readingQuestionOptionSchema).length(4),
  correctOptionId: z.enum(["A", "B", "C", "D"]),
  explanationVi: z.string().min(1),
});

export const aiListeningExerciseSchema = z.object({
  id: z.string().min(1),
  level: readingLevelSchema,
  title: z.string().min(1),
  lines: z.array(aiListeningLineSchema).min(2),
  questions: z.array(aiListeningQuestionSchema).min(1),
});

export type AiListeningExercise = z.infer<typeof aiListeningExerciseSchema>;
export type AiListeningLine = z.infer<typeof aiListeningLineSchema>;

export type GenerateListeningInput = {
  level: z.infer<typeof readingLevelSchema>;
  topic?: ListeningTopic;
  length?: ListeningLength;
  questionCount?: number;
};

export const generateListeningExercise = async (input: GenerateListeningInput) =>
  aiListeningExerciseSchema.parse(
    (await api.post<ApiEnvelope<unknown>>("/api/v1/practice/listening/generate", input)).data,
  );

const STORAGE_KEY = "miraigo.ai-listening.lessons";
const LIMIT = 20;

/** Generated lessons are kept in this browser, newest first, so they can be opened again later. */
export const listAiListening = (): AiListeningExercise[] => {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(STORAGE_KEY);
    const items: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(items) ? items.flatMap((item) => {
      const parsed = aiListeningExerciseSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }) : [];
  } catch {
    return [];
  }
};

const listeners = new Set<() => void>();

const store = (items: AiListeningExercise[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, LIMIT)));
  } catch {
    // Private mode or a full storage only loses the history.
  }
  listeners.forEach((listener) => listener());
};

let cache: { raw: string | null; items: AiListeningExercise[] } = { raw: null, items: [] };
const EMPTY: AiListeningExercise[] = [];

const snapshot = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== cache.raw) cache = { raw, items: listAiListening() };
  return cache.items;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

/** The saved lessons, read after hydration so the server render and the first client render match. */
export const useAiListeningLessons = () => useSyncExternalStore(subscribe, snapshot, () => EMPTY);

export const saveAiListening = (exercise: AiListeningExercise) =>
  store([exercise, ...listAiListening().filter((item) => item.id !== exercise.id)]);

export const removeAiListening = (id: string) => store(listAiListening().filter((item) => item.id !== id));

export const loadAiListening = (id?: string | null): AiListeningExercise | null => {
  const items = listAiListening();
  return (id ? items.find((item) => item.id === id) : items[0]) ?? null;
};
