import { z } from 'zod';

import { api } from '@/integrations/api/api-client';
import type { ApiEnvelope } from '@/shared/types/api';

const XpSummarySchema = z.object({
  totalXp: z.number(),
  level: z.number(),
  xpInLevel: z.number(),
  xpPerLevel: z.number().positive(),
  earnedToday: z.number(),
  tasks: z.array(z.object({
    code: z.string(),
    title: z.string(),
    progress: z.number(),
    target: z.number().positive(),
    rewardXp: z.number(),
    done: z.boolean(),
  })),
});
export type XpSummary = z.infer<typeof XpSummarySchema>;

export const xpSummaryKey = ['xp', 'summary'] as const;

export const getXpSummary = async (signal?: AbortSignal) =>
  XpSummarySchema.parse((await api.get<ApiEnvelope<unknown>>('/api/v1/xp/summary', { signal })).data);
