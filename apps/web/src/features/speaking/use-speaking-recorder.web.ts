import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { transcriptScore } from '@/features/practice/data/transcript-score';
import { useVoiceRecorder } from '@/features/web/practice/voice/use-voice-recorder';
import { predictAudio } from '@/features/web/practice/voice/voice-ai.service';

type Result = { text: string; score: number; uri: string };

export function useSpeakingRecorder() {
  const { isRecording, error: microphoneError, startRecording, stopRecording, reset } = useVoiceRecorder();
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const capture = useRef<{ reference: string; onResult: (result: Result) => void } | null>(null);
  const request = useRef<AbortController | null>(null);
  const clips = useRef<string[]>([]);

  useFocusEffect(useCallback(() => () => {
    request.current?.abort();
    request.current = null;
    capture.current = null;
    setBusy(false);
    reset();
    clips.current.forEach((uri) => URL.revokeObjectURL(uri));
    clips.current = [];
  }, [reset]));

  useEffect(() => {
    if (!isRecording) return;
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(timer);
  }, [isRecording]);

  async function toggle(reference: string, onResult: (result: Result) => void) {
    if (isRecording) {
      stopRecording();
      return;
    }
    if (capture.current || request.current) return;
    const current = { reference, onResult };
    capture.current = current;
    setError('');
    setSeconds(0);
    setBusy(true);
    const started = await startRecording((blob) => {
      if (capture.current !== current) return;
      setBusy(true);
      const controller = new AbortController();
      request.current = controller;
      const timeout = setTimeout(() => controller.abort(), 45_000);
      void predictAudio(blob, controller.signal).then((result) => {
        if (capture.current !== current || controller.signal.aborted) return;
        const uri = URL.createObjectURL(blob);
        clips.current.push(uri);
        current.onResult({
          text: result.transcript,
          score: transcriptScore(current.reference, result.transcript),
          uri,
        });
      }).catch(() => {
        if (capture.current === current) setError('Chưa phân tích được bản ghi. Hãy kiểm tra dịch vụ nhận diện và thử lại.');
      }).finally(() => {
        clearTimeout(timeout);
        if (request.current === controller) request.current = null;
        if (capture.current === current) {
          capture.current = null;
          setBusy(false);
        }
      });
    });
    if (capture.current === current) {
      if (!started) capture.current = null;
      setBusy(false);
    }
  }

  // Capture errors clear the outstanding turn so the user can try again.
  useEffect(() => {
    if (microphoneError) capture.current = null;
  }, [microphoneError]);

  return { isRecording, seconds, busy, error: error || microphoneError, toggle };
}
