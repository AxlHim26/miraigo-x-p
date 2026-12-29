import { z } from 'zod';

import { api } from '@/integrations/api/api-client';
import type { ApiEnvelope } from '@/shared/types/api';

const status = z.enum(['PENDING', 'APPROVED', 'REJECTED']);
export type ReviewStatus = z.infer<typeof status>;

export const reviewStatusNames: Record<ReviewStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Bị từ chối',
};

const exam = z.object({
  id: z.number(),
  title: z.string(),
  level: z.string(),
  questionCount: z.number(),
  reviewStatus: status,
  reviewComment: z.string().nullish(),
  reviewedBy: z.string().nullish(),
});
export type ReviewExam = z.infer<typeof exam>;

const detail = z.object({
  exam,
  sections: z.array(z.object({
    id: z.number(),
    title: z.string(),
    questions: z.array(z.object({
      id: z.number(),
      number: z.number(),
      prompt: z.string(),
      passageText: z.string().nullish(),
      audioUrl: z.string().nullish(),
      options: z.array(z.object({ key: z.string(), text: z.string() })),
      correctOptionKey: z.string().nullish(),
      explanation: z.string().nullish(),
    })),
  })),
});
export type ReviewDetail = z.infer<typeof detail>;

export const reviewExamsKey = ['lecturer', 'exams'] as const;

export async function getReviewExams(signal?: AbortSignal) {
  const response = await api.get<ApiEnvelope<unknown>>('/api/v1/lecturer/exams', { signal });
  return z.array(exam).parse(response.data);
}

export async function getReviewExam(examId: number, signal?: AbortSignal) {
  const response = await api.get<ApiEnvelope<unknown>>(`/api/v1/lecturer/exams/${examId}`, { signal });
  return detail.parse(response.data);
}

export async function submitReview(examId: number, decision: 'APPROVED' | 'REJECTED', comment: string) {
  await api.post(`/api/v1/lecturer/exams/${examId}/review`, { decision, comment: comment.trim() || null });
}
