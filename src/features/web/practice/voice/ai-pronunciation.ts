import { AiError, type AiClient } from '@/integrations/ai/ai-client';
import { getAiClient } from '@/integrations/ai/app-client';

export type PlatformPronunciation = Awaited<ReturnType<AiClient['evaluatePronunciation']>>;
export type PronunciationWord = PlatformPronunciation['words'][number];

/** Whether the learner's browser can reach the MiraiGo AI platform (it is optional in the app config). */
export async function hasAiPlatform() {
  return (await getAiClient()) !== null;
}

/** Mora-level scoring on the AI platform, or `null` when no platform is configured. */
export async function evaluateOnPlatform(audio: Blob, referenceText: string, signal?: AbortSignal) {
  const client = await getAiClient();
  if (!client) return null;
  return client.evaluatePronunciation(audio, referenceText, { signal });
}

/** Speech to text with timestamps on the AI platform, or `null` when no platform is configured. */
export async function transcribeOnPlatform(audio: Blob, signal?: AbortSignal) {
  const client = await getAiClient();
  if (!client) return null;
  return client.transcribe(audio, { wordTimestamps: true, signal });
}

/** A short Vietnamese explanation for a failed request to the AI platform. */
export function describePlatformError(error: unknown) {
  if (!(error instanceof AiError)) return 'Không chấm được bản ghi này.';
  if (error.status === 401) return 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại rồi thử lại.';
  if (error.status === 429) return 'AI đang bận, hãy thử lại sau vài giây.';
  if (error.status === 413 || error.status === 422) return 'Bản ghi quá dài hoặc không hợp lệ. Hãy đọc ngắn hơn.';
  if (error.errorCode === 'TIMEOUT' || error.errorCode === 'NETWORK') return 'Không kết nối được tới AI platform. Hãy kiểm tra dịch vụ đang chạy.';
  return error.message || 'Không chấm được bản ghi này.';
}

export const wordStatusLabel: Record<PronunciationWord['status'], string> = {
  ok: 'Đúng',
  partial: 'Gần đúng',
  missed: 'Thiếu hoặc sai',
};
