import { useCallback, useRef, useState } from "react";

import { cn } from "@/features/web/styles/cn";

import VoiceRecorderButton from "./voice-recorder-button";
import { pronunciationSentences } from "./pronunciation-data";
import { useVoiceRecorder } from "./use-voice-recorder";
import { predictAudio } from "./voice-ai.service";
import type { PronunciationResult } from "./voice-ai.types";
import { LANGUAGE_MAP } from "./voice-ai.types";

const jp = "font-['Noto_Sans_JP',sans-serif]";
const OK = "#2E7D4F";
const BAD = "#B23A3A";
const WARN = "#B7791F";
const textButton =
  "rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white";

function computeScore(
  expected: string,
  actual: string,
): { score: number; matched: string[]; unmatched: string[] } {
  // Normalize: lowercase, strip punctuation (keep kana/kanji/letters)
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[、。？！?!.,\s]+/g, " ")
      .trim();

  const expectedTokens = norm(expected).split(" ").filter(Boolean);
  const actualTokens = norm(actual).split(" ").filter(Boolean);
  const actualSet = new Set(actualTokens);

  const matched: string[] = [];
  const unmatched: string[] = [];

  for (const t of expectedTokens) {
    if (actualSet.has(t)) {
      matched.push(t);
    } else {
      unmatched.push(t);
    }
  }

  const score =
    expectedTokens.length > 0 ? Math.round((matched.length / expectedTokens.length) * 100) : 0;

  return { score, matched, unmatched };
}

export default function PracticePronunciationView() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { isRecording, audioBlob, audioUrl, startRecording, stopRecording, reset, error: recordingError } =
    useVoiceRecorder({ autoStopMs: 15_000 });

  const sentence = pronunciationSentences[currentIdx];

  const handleAnalyze = useCallback(async () => {
    if (!audioBlob || !sentence) return;
    setIsAnalyzing(true);
    setError(null);

    try {
      const data = await predictAudio(audioBlob);
      const isCorrectLang = data.language === "ja";
      const { score, matched, unmatched } = computeScore(sentence.japanese, data.transcript);

      setResult({
        language: data.language,
        confidence: data.confidence,
        transcript: data.transcript,
        isCorrectLanguage: isCorrectLang,
        matchedWords: matched,
        unmatchedWords: unmatched,
        score,
      });
    } catch {
      setError("Không thể kết nối tới Voice AI server. Hãy kiểm tra server đang chạy.");
    } finally {
      setIsAnalyzing(false);
    }
  }, [audioBlob, sentence]);

  const handleNext = useCallback(() => {
    setCurrentIdx((prev) => (prev + 1) % pronunciationSentences.length);
    setResult(null);
    setError(null);
    reset();
  }, [reset]);

  const handlePlayback = useCallback(() => {
    if (audioUrl && audioRef.current) {
      audioRef.current.src = audioUrl;
      void audioRef.current.play().catch(() => setError("Không phát được bản ghi."));
    }
  }, [audioUrl]);

  const langInfo = result ? LANGUAGE_MAP[result.language] : null;

  if (!sentence) return null;

  const scoreColor = result ? (result.score >= 70 ? OK : result.score >= 40 ? WARN : BAD) : undefined;
  const status = isRecording ? "Đang thu âm · bấm để dừng" : isAnalyzing ? "Đang chấm…" : audioBlob ? "Đã thu xong" : "Bấm micro rồi đọc to câu trên";

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[680px] flex-col pb-12">
      <div className="border-b border-[var(--app-border)] pb-5">
        <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Luyện phát âm</h1>
        <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">Đọc to câu tiếng Nhật, AI nghe lại và chấm điểm.</p>
      </div>

      <div className="mt-6 flex items-center justify-between text-[13px] text-slate-500 dark:text-neutral-400">
        <span>
          <span className="font-semibold text-[var(--brand-deep)]">{sentence.level}</span> · Câu {currentIdx + 1} / {pronunciationSentences.length}
        </span>
      </div>
      <div className="mt-2 h-px bg-[var(--app-border)]">
        <div className="h-px bg-[var(--brand)] transition-[width] duration-300" style={{ width: `${((currentIdx + 1) / pronunciationSentences.length) * 100}%` }} />
      </div>

      <div className="mt-12 text-center">
        <p lang="ja" className={`${jp} text-[30px] font-medium leading-[1.6] text-slate-950 dark:text-white`}>
          {sentence.japanese}
        </p>
        <p className="mt-2 text-[16px] text-slate-500 dark:text-neutral-400">{sentence.romaji}</p>
        <p className="mt-1 text-[15px] text-slate-600 dark:text-neutral-300">{sentence.meaning}</p>
      </div>

      <div className="mt-12 flex flex-col items-center">
        <VoiceRecorderButton isRecording={isRecording} onStart={startRecording} onStop={stopRecording} disabled={isAnalyzing} />
        <p className="mt-3 text-[13px] text-slate-400" aria-live="polite">
          {status}
        </p>
      </div>

      {recordingError || error ? (
        <p role="alert" className="mt-6 text-center text-[14px]" style={{ color: BAD }}>
          {recordingError ?? error}
        </p>
      ) : null}

      {result ? (
        <div className="mt-10 border-t border-[var(--app-border)] pt-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Kết quả</h2>
            <p className="text-[28px] font-bold tabular-nums" style={{ color: scoreColor }}>
              {result.score}
              <span className="text-[15px] font-semibold">%</span>
            </p>
          </div>
          <dl className="mt-3 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)] text-[15px]">
            <div className="flex gap-6 py-3">
              <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">Ngôn ngữ</dt>
              <dd style={{ color: result.isCorrectLanguage ? OK : BAD }} className="font-medium">
                {result.isCorrectLanguage ? "Tiếng Nhật" : (langInfo?.label ?? result.language.toUpperCase())}
                <span className="ml-2 text-[13px] font-normal text-slate-400">{(result.confidence * 100).toFixed(0)}% tin cậy</span>
              </dd>
            </div>
            <div className="flex gap-6 py-3">
              <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">AI nghe được</dt>
              <dd lang="ja" className={`${jp} text-slate-950 dark:text-white`}>
                {result.transcript || "(không nghe rõ)"}
              </dd>
            </div>
            {result.unmatchedWords.length ? (
              <div className="flex gap-6 py-3">
                <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">Chưa khớp</dt>
                <dd lang="ja" className={jp} style={{ color: BAD }}>
                  {result.unmatchedWords.join("　")}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      ) : null}

      <div className="mt-8 flex items-center gap-1">
        {audioBlob ? (
          <button type="button" onClick={handlePlayback} className={textButton}>
            Nghe lại bản ghi
          </button>
        ) : null}
        <div className="ml-auto flex items-center gap-1">
          {audioBlob && !result ? (
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              disabled={isAnalyzing}
              className="h-10 min-w-[112px] rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-40"
            >
              {isAnalyzing ? "Đang chấm…" : "Chấm điểm"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className={cn(
                "h-10 min-w-[112px] rounded-lg px-4 text-[14px] font-semibold transition",
                result ? "bg-[var(--brand)] text-white hover:bg-[var(--brand-deep)]" : "text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white",
              )}
            >
              {result ? "Câu tiếp →" : "Bỏ qua →"}
            </button>
          )}
        </div>
      </div>

      <audio ref={audioRef} hidden />
    </div>
  );
}
