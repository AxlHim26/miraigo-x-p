import { getAiClient } from '@/integrations/ai/app-client';
import type { AiClient } from '@/integrations/ai/ai-client';

/** The AI client, or a readable error when read-aloud is unavailable (demo mode / no AI platform). */
export async function requireTtsClient(): Promise<AiClient> {
  const client = await getAiClient();
  if (!client) throw new Error('Tính năng đọc văn bản chưa được bật trong bản này.');
  return client;
}

export function describeTtsError(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export const SPEEDS = [0.8, 1.0, 1.2] as const;
export const MAX_REFERENCE_SECONDS = 10;
