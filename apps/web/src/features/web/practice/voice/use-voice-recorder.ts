import { useCallback, useEffect, useRef, useState } from 'react';

type Capture = {
  stream?: MediaStream;
  recorder?: MediaRecorder;
  timer?: ReturnType<typeof setTimeout>;
};

function release(capture: Capture | null) {
  if (!capture) return;
  clearTimeout(capture.timer);
  capture.stream?.getTracks().forEach((track) => track.stop());
}

export function useVoiceRecorder({ autoStopMs = 15_000 } = {}) {
  const active = useRef<Capture | null>(null);
  const url = useRef<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  const dispose = useCallback(() => {
    const capture = active.current;
    active.current = null;
    release(capture);
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = null;
  }, []);

  useEffect(() => dispose, [dispose]);

  const reset = useCallback(() => {
    dispose();
    setIsRecording(false);
    setAudioBlob(null);
    setAudioUrl(null);
    setError('');
  }, [dispose]);

  const stopRecording = useCallback(() => {
    const recorder = active.current?.recorder;
    if (recorder?.state === 'recording') recorder.stop();
  }, []);

  const startRecording = useCallback(async (onCaptured?: (blob: Blob) => void) => {
    if (active.current) return false;
    reset();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Để ghi âm, hãy mở trang bằng HTTPS hoặc localhost trên trình duyệt có hỗ trợ micro.');
      return false;
    }

    const capture: Capture = {};
    active.current = capture;
    try {
      capture.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (active.current !== capture) {
        release(capture);
        return false;
      }

      const recorder = new MediaRecorder(capture.stream);
      const chunks: Blob[] = [];
      capture.recorder = recorder;
      recorder.ondataavailable = ({ data }) => { if (data.size > 0) chunks.push(data); };
      recorder.onerror = () => {
        if (active.current !== capture) return;
        reset();
        setError('Không thu được âm thanh. Hãy kiểm tra micro và thử lại.');
      };
      recorder.onstop = () => {
        release(capture);
        if (active.current !== capture) return;
        active.current = null;
        setIsRecording(false);
        const blob = new Blob(chunks, { type: recorder.mimeType });
        if (!blob.size) {
          setError('Bản ghi trống. Hãy thử lại.');
          return;
        }
        if (onCaptured) {
          onCaptured(blob);
          return;
        }
        url.current = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url.current);
      };
      recorder.start();
      setIsRecording(true);
      capture.timer = setTimeout(stopRecording, autoStopMs);
      return true;
    } catch {
      release(capture);
      if (active.current === capture) {
        active.current = null;
        setError('Không truy cập được micro. Hãy kiểm tra quyền trong trình duyệt.');
      }
      return false;
    }
  }, [autoStopMs, reset, stopRecording]);

  return { isRecording, audioBlob, audioUrl, error, startRecording, stopRecording, reset };
}
