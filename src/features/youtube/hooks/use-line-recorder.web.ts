import { useCallback, useEffect, useRef, useState } from 'react';

import { describePlatformError, evaluateOnPlatform } from '@/features/web/practice/voice/ai-pronunciation';
import type { PronunciationResult } from '@/integrations/ai/ai-client';

// The platform scores at most 30 s of audio.
const MAX_RECORDING_MS = 25_000;

export type LineScore = { line: number; result: PronunciationResult };

const mimeType = () =>
  ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'].find((type) => MediaRecorder.isTypeSupported(type));

/**
 * Browser version of the line recorder: records the learner repeating one caption line with the
 * microphone and has the AI platform score it against that line.
 */
export function useLineRecorder(onScore?: (line: number, result: PronunciationResult) => void) {
  const [isRecording, setIsRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [scores, setScores] = useState<Record<number, PronunciationResult>>({});
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const target = useRef<{ line: number; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef<AbortController | null>(null);
  const alive = useRef(true);
  const report = useRef(onScore);
  useEffect(() => {
    report.current = onScore;
  });

  const release = useCallback(() => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    recorder.current = null;
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
      request.current?.abort();
      if (recorder.current?.state === 'recording') recorder.current.stop();
      release();
    };
  }, [release]);

  const score = useCallback(async (blob: Blob, current: { line: number; text: string }) => {
    setBusy(true);
    try {
      const controller = new AbortController();
      request.current = controller;
      const result = await evaluateOnPlatform(blob, current.text, controller.signal);
      if (!alive.current) return;
      if (!result) {
        setMessage('Chưa cấu hình dịch vụ chấm phát âm.');
        return;
      }
      setScores((previous) => ({ ...previous, [current.line]: result }));
      report.current?.(current.line, result);
    } catch (error) {
      if (alive.current) setMessage(describePlatformError(error));
    } finally {
      request.current = null;
      if (alive.current) setBusy(false);
    }
  }, []);

  const stop = useCallback(async () => {
    const current = target.current;
    const active = recorder.current;
    if (!current || !active) return;
    target.current = null;
    if (timer.current) clearTimeout(timer.current);
    setIsRecording(false);
    const finished = new Promise<void>((resolve) => {
      active.onstop = () => resolve();
    });
    if (active.state === 'recording') active.stop();
    await finished;
    const blob = new Blob(chunks.current, { type: active.mimeType || 'audio/webm' });
    chunks.current = [];
    release();
    if (!alive.current) return;
    // Under a second is a mis-tap, not an attempt.
    if (blob.size < 2_000) {
      setMessage('Bản ghi quá ngắn. Hãy bấm ghi âm rồi đọc cả câu.');
      return;
    }
    await score(blob, current);
  }, [release, score]);

  const start = useCallback(async (line: number, text: string) => {
    if (target.current || busy) return;
    setMessage('');
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setMessage('Trình duyệt này không hỗ trợ ghi âm.');
        return;
      }
      const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        audio.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = audio;
      chunks.current = [];
      const type = mimeType();
      const media = new MediaRecorder(audio, type ? { mimeType: type } : undefined);
      media.ondataavailable = (event) => {
        if (event.data.size) chunks.current.push(event.data);
      };
      recorder.current = media;
      target.current = { line, text };
      media.start();
      setIsRecording(true);
      timer.current = setTimeout(() => void stop(), MAX_RECORDING_MS);
    } catch {
      release();
      setMessage('Cần quyền micro để ghi âm. Hãy cho phép micro cho trang này trong trình duyệt.');
    }
  }, [busy, release, stop]);

  return { isRecording, busy, message, scores, start, stop };
}
