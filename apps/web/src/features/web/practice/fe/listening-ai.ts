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
  questionCount?: number;
};

export const generateListeningExercise = async (input: GenerateListeningInput) =>
  aiListeningExerciseSchema.parse(
    (await api.post<ApiEnvelope<unknown>>("/api/v1/practice/listening/generate", input)).data,
  );

const STORAGE_KEY = "miraigo.ai-listening";

/** Keeps the latest generated lesson so its page survives a reload. */
export const saveAiListening = (exercise: AiListeningExercise) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(exercise));
  } catch {
    // Private mode or a full storage only loses the reload.
  }
};

export const loadAiListening = (): AiListeningExercise | null => {
  try {
    const raw = typeof sessionStorage === "undefined" ? null : sessionStorage.getItem(STORAGE_KEY);
    return raw ? aiListeningExerciseSchema.parse(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};
