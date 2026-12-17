import { useCallback, useRef, useState } from "react";

import { describeIssue } from "@/features/practice/services/pronunciation-feedback";
import { cn } from "@/features/web/styles/cn";

import { describePlatformError, evaluateOnPlatform, type PlatformPronunciation, wordStatusLabel } from "./ai-pronunciation";
import VoiceRecorderButton from "./voice-recorder-button";
import { pronunciationSentences } from "./pronunciation-data";
import { useModelSpeech } from "./use-model-speech";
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
  // Mora-level result from the MiraiGo AI platform; `result` above is then only the language label.
  const [platform, setPlatform] = useState<PlatformPronunciation | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const model = useModelSpeech(0.9);

  const { isRecording, audioBlob, audioUrl, startRecording, stopRecording, reset, error: recordingError } =
    useVoiceRecorder({ autoStopMs: 15_000 });

  const sentence = pronunciationSentences[currentIdx];

  const handleAnalyze = useCallback(async () => {
    if (!audioBlob || !sentence) return;
    setIsAnalyzing(true);
    setError(null);

    try {
      // The language label comes from the legacy voice service and never changes the score; the score
      // comes from the AI platform when it is configured.
      const [scored, labelled] = await Promise.allSettled([
        evaluateOnPlatform(audioBlob, sentence.japanese),
        predictAudio(audioBlob),
      ]);
      const label = labelled.status === "fulfilled" ? labelled.value : null;
      const platformScore = scored.status === "fulfilled" ? scored.value : null;

      if (scored.status === "rejected" && !label) {
        setError(describePlatformError(scored.reason));
        return;
      }

      if (platformScore) {
        setPlatform(platformScore);
        setResult(
          label
            ? {
                language: label.language,
                confidence: label.confidence,
                transcript: platformScore.recognizedText,
                isCorrectLanguage: label.language === "ja",
                matchedWords: [],
                unmatchedWords: [],
                score: Math.round(platformScore.scores.overall),
              }
            : {
                language: "ja",
                confidence: 0, // no language label available; the row is hidden in that case
                transcript: platformScore.recognizedText,
                isCorrectLanguage: true,
                matchedWords: [],
                unmatchedWords: [],
                score: Math.round(platformScore.scores.overall),
              },
        );
        return;
      }

      // No AI platform (or it failed): keep the earlier word-matching score from the voice service.
      if (!label) return;
      const { score, matched, unmatched } = computeScore(sentence.japanese, label.transcript);
      setPlatform(null);
      setResult({
        language: label.language,
        confidence: label.confidence,
        transcript: label.transcript,
        isCorrectLanguage: label.language === "ja",
        matchedWords: matched,
        unmatchedWords: unmatched,
        score,
      });
    } catch {
      setError("Không thể kết nối tới dịch vụ chấm phát âm. Hãy kiểm tra server đang chạy.");
    } finally {
      setIsAnalyzing(false);
    }
  }, [audioBlob, sentence]);

  const handleNext = useCallback(() => {
    setCurrentIdx((prev) => (prev + 1) % pronunciationSentences.length);
    setResult(null);
    setPlatform(null);
    setError(null);
    model.stop();
    reset();
  }, [model, reset]);

  const handlePlayback = useCallback(() => {
    if (audioUrl && audioRef.current) {
      audioRef.current.src = audioUrl;
      void audioRef.current.play().catch(() => setError("Không phát được bản ghi."));
    }
  }, [audioUrl]);

  // The model sentence: the AI platform's VOICEVOX voice, or the browser's voice when it is unavailable.
  const handleListen = useCallback(async () => {
    if (!sentence) return;
    const text = sentence.japanese.replace(/[？?！!。、]/g, "");
    if (await model.speak(text)) return;

    const synth = typeof window === "undefined" ? undefined : window.speechSynthesis;
    if (!synth) {
      setError("Không phát được giọng mẫu.");
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";
    utterance.rate = 0.85;
    const voice = synth.getVoices().find((item) => item.lang.startsWith("ja"));
    if (voice) utterance.voice = voice;
    synth.speak(utterance);
  }, [model, sentence]);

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
        <button
          type="button"
          onClick={() => void handleListen()}
          disabled={isRecording || model.state === "loading"}
          className={cn(
            "mt-5 rounded-lg border border-[var(--app-border)] px-3 py-1.5 text-[14px] font-medium text-[var(--brand-deep)] transition hover:border-[var(--brand-border)] disabled:opacity-40",
            model.state === "playing" && "border-[var(--brand)]",
          )}
        >
          {model.state === "loading" ? "Đang tạo giọng…" : model.state === "playing" ? "Đang phát…" : "Nghe mẫu"}
        </button>
        {model.credit ? <p className="mt-2 text-[12px] text-slate-400">Giọng đọc: {model.credit}</p> : null}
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
            {platform && result.confidence === 0 ? null : (
              <div className="flex gap-6 py-3">
                <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">Ngôn ngữ</dt>
                <dd style={{ color: result.isCorrectLanguage ? OK : BAD }} className="font-medium">
                  {result.isCorrectLanguage ? "Tiếng Nhật" : (langInfo?.label ?? result.language.toUpperCase())}
                  <span className="ml-2 text-[13px] font-normal text-slate-400">{(result.confidence * 100).toFixed(0)}% tin cậy</span>
                </dd>
              </div>
            )}
            {platform ? (
              <>
                <div className="flex gap-6 py-3">
                  <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">Chi tiết điểm</dt>
                  <dd className="tabular-nums">
                    Độ chính xác <span className="font-semibold">{Math.round(platform.scores.accuracy)}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    Độ đầy đủ <span className="font-semibold">{Math.round(platform.scores.completeness)}</span>
                  </dd>
                </div>
                <div className="flex gap-6 py-3">
                  <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">Theo mora</dt>
                  <dd className="tabular-nums">
                    {platform.counts.matched}/{platform.counts.morae} đúng
                    {platform.counts.omitted ? ` · thiếu ${platform.counts.omitted}` : ""}
                    {platform.counts.substituted ? ` · sai ${platform.counts.substituted}` : ""}
                    {platform.counts.inserted ? ` · thừa ${platform.counts.inserted}` : ""}
                    {platform.speechRateMoraePerSecond ? (
                      <span className="ml-2 text-[13px] text-slate-400">{platform.speechRateMoraePerSecond.toFixed(1)} mora/giây</span>
                    ) : null}
                  </dd>
                </div>
              </>
            ) : null}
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

          {platform ? (
            <div className="mt-6">
              <h3 className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Từng từ</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {platform.words.map((word, index) => {
                  const color = word.status === "ok" ? OK : word.status === "partial" ? WARN : BAD;
                  return (
                    <li
                      key={`${word.text}-${index}`}
                      lang="ja"
                      title={wordStatusLabel[word.status]}
                      className={`${jp} rounded-lg border px-3 py-1.5 text-[16px]`}
                      style={{ borderColor: color, color }}
                    >
                      {word.text}
                    </li>
                  );
                })}
              </ul>
              <ul className="mt-4 space-y-2 text-[14px] text-slate-600 dark:text-neutral-300">
                {platform.words
                  .filter((word) => word.status !== "ok")
                  .flatMap((word) => word.issues.map((issue) => ({ word: word.text, message: describeIssue(issue) })))
                  .slice(0, 6)
                  .map((issue, index) => (
                    <li key={index}>
                      <span lang="ja" className={`${jp} font-medium`}>{issue.word}</span>: {issue.message}
                    </li>
                  ))}
              </ul>
              <p className="mt-4 text-[12px] text-slate-400">
                Điểm chỉ là chỉ dẫn để luyện thêm, không phải điểm chấm. Hệ thống chưa đánh giá âm nhấn hay ngữ điệu.
              </p>
            </div>
          ) : null}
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
