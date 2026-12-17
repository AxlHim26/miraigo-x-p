import { z } from 'zod';

import { env, getServiceOrigin } from '@/core/config/env';
import { getVoiceOrigin } from '@/features/practice/services/voice-origin';

import type { VoiceStreamEvent } from './voice-ai.types';

const prediction = z.object({ language: z.string(), confidence: z.number(), transcript: z.string() });

/**
 * `/predict` and `/predict-stream` belong to the legacy voice service. When the AI platform is also
 * configured, `getVoiceOrigin` would return the platform, which has no such routes, so the legacy
 * service is preferred here and the platform is only the fallback.
 */
const legacyVoiceOrigin = () => getServiceOrigin(env.voiceBaseUrl) ?? getVoiceOrigin();

async function submit(path: '/predict' | '/predict-stream', audio: Blob, signal: AbortSignal) {
  const origin = legacyVoiceOrigin();
  if (!origin) throw new Error('Chưa cấu hình dịch vụ nhận diện giọng nói.');
  const body = new FormData();
  const extension = audio.type.includes('mp4') ? 'm4a' : audio.type.includes('ogg') ? 'ogg' : 'webm';
  body.append('audio', audio, audio instanceof File ? audio.name : `record.${extension}`);
  const response = await fetch(new URL(path, origin), { method: 'POST', body, signal });
  if (!response.ok) throw new Error('Dịch vụ nhận diện giọng nói chưa phản hồi.');
  return response;
}

export async function predictAudio(audio: Blob, signal = AbortSignal.timeout(45_000)) {
  const response = await submit('/predict', audio, signal);
  return prediction.parse(await response.json());
}

export async function predictAudioStream(audio: Blob, onEvent: (event: VoiceStreamEvent) => void) {
  const response = await submit('/predict-stream', audio, AbortSignal.timeout(120_000));
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Không có dữ liệu phiên âm.');
  const decoder = new TextDecoder();
  let pending = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      const lines = (pending + (done ? decoder.decode() + '\n' : decoder.decode(value, { stream: true }))).split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const event: VoiceStreamEvent = JSON.parse(line.slice(5));
        onEvent(event);
        if (event.step === 'done' || event.step === 'error') return;
      }
      if (done) throw new Error('Phiên âm dừng giữa chừng.');
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
