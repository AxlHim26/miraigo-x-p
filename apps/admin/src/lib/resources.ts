import { queryOptions } from "@tanstack/react-query";
import { apiRequest } from "./api-client";
import { getCourses, getUsers } from "./lms-api";
import { queryKeys } from "./query-keys";

export const coursesQuery = queryOptions({ queryKey: queryKeys.courses, queryFn: () => getCourses(true) });
export const usersQuery = queryOptions({ queryKey: queryKeys.users, queryFn: getUsers });

export type WordSet = { canEdit: boolean; id: string; title: string; level?: string; wordCount: number; description?: string };
export type Word = { id: string; japanese: string; reading: string; meaning: string; example?: string; exampleMeaning?: string };
type VocabCourse = { id: number; title: string; level: string; totalWords: number };
type VocabPage = { content: VocabCourse[]; totalPages: number };
type Entry = Omit<Word, "id" | "japanese"> & { id: number; term: string };
type ImportRows = { successCount: number; totalRows: number; errors?: string[] };
type GrammarBook = { id: number; title: string; level: string; isActive: boolean };
type Leaderboard = { weekStart: string; weekEnd: string; entries: { rank: number; username: string; xp: number }[] };
type Summary = { tasks: { code: string; title: string; target: number; rewardXp: number }[] };
type Exam = { id: number; code: string; title: string; level: string; totalDurationMinutes: number };
type Question = { id: number; questionNumber: number; prompt: string; passageText?: string; audioUrl?: string; options: { key: string; text: string }[] };
type ExamDetail = Exam & { sections: { id: number; title: string; durationMinutes: number; questions: Question[] }[] };
type ImportedExam = { examCode: string; importedSections: number; importedQuestions: number; skippedQuestions: number; warnings?: string[] };

function resource<T>(path: string) {
  return queryOptions({ queryKey: ["resource", path], queryFn: () => apiRequest<T>("/api/v1/" + path) });
}

export const communityQuery = resource<WordSet[]>("vocab/sets?community=true");
export const wordsQuery = (id: string) => resource<Word[]>("vocab/sets/" + encodeURIComponent(id) + "/words");
export const vocabPage = (page: number) => resource<VocabPage>("vocab/courses?size=20&page=" + page);
export const vocabDetail = (id: number) => resource<VocabCourse & { entries: Entry[] }>("vocab/courses/" + id);
export const booksQuery = resource<GrammarBook[]>("grammar-books");
export const leaderboardQuery = resource<Leaderboard>("xp/leaderboard");
export const tasksQuery = resource<Summary>("xp/summary");
export const examsQuery = resource<Exam[]>("jlpt/exams");
export const examQuery = (id: number) => resource<ExamDetail>("jlpt/exams/" + id);

export function importVocabulary(file: File, courseId: number) {
  const body = new FormData();
  body.set("file", file, file.name.replace(/\.xlsx$/i, ".xlsx"));
  body.set("courseId", String(courseId));
  return apiRequest<ImportRows>("/api/v1/admin/vocab/import", { method: "POST", body });
}

export const importExam = (payload: { title: string; level: string; sections: unknown[] }) =>
  apiRequest<ImportedExam>("/api/v1/jlpt/community-exams/import", { method: "POST", body: JSON.stringify(payload) });
