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

export const generateReadingExercise = async (proficiencyLevel: ProficiencyLevel) =>
  readingExerciseSchema.parse(await post("generate", { proficiencyLevel }));

export const annotateReadingLines = async (lines: string[]) =>
  readingAnnotationResponseSchema.parse(await post("annotate", { lines })).items;

export const explainReadingWord = async (word: string, context: string) =>
  readingWordExplanationSchema.parse(await post("word", { word, context }));
