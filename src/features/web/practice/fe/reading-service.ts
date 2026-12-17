import { api } from "@/integrations/api/api-client";
import type { ApiEnvelope } from "@/shared/types/api";

import type { ProficiencyLevel } from "./agent";
import {
  readingAnnotationResponseSchema,
  readingExerciseSchema,
  readingWordExplanationSchema,
} from "./reading";

// Same contract as the miraigo-fe service, but through miraigo-be like the app.
const post = async (path: string, body: unknown) =>
  (await api.post<ApiEnvelope<unknown>>(`/api/v1/practice/reading/${path}`, body)).data;

export type GenerateReadingInput = {
  proficiencyLevel: ProficiencyLevel;
  /** Free-text wish from the learner, at most 300 characters. */
  instructions?: string;
};

export const generateReadingExercise = async ({ proficiencyLevel, instructions }: GenerateReadingInput) => {
  const wish = instructions?.trim();
  return readingExerciseSchema.parse(await post("generate", wish ? { proficiencyLevel, instructions: wish } : { proficiencyLevel }));
};

export const annotateReadingLines = async (lines: string[]) =>
  readingAnnotationResponseSchema.parse(await post("annotate", { lines })).items;

export const explainReadingWord = async (word: string, context: string) =>
  readingWordExplanationSchema.parse(await post("word", { word, context }));
