import { useCallback, useRef, useState } from "react";

import { describeIssue } from "@/features/practice/services/pronunciation-feedback";
import { cn } from "@/features/web/styles/cn";

import { describePlatformError, evaluateOnPlatform, type PlatformPronunciation, wordStatusLabel } from "./ai-pronunciation";
import VoiceRecorderButton from "./voice-recorder-button";
import { shadowingSentences } from "./shadowing-data";
import { useModelSpeech } from "./use-model-speech";
import { useVoiceRecorder } from "./use-voice-recorder";
import { predictAudio } from "./voice-ai.service";
import { LANGUAGE_MAP } from "./voice-ai.types";

const jp = "font-['Noto_Sans_JP',sans-serif]";
const OK = "#2E7D4F";
const BAD = "#B23A3A";
const WARN = "#B7791F";
const textButton =
  "rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white";
const primaryButton =
  "h-10 min-w-[112px] rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-30";

/* ------------------------------------------------------------------ */
/*  Character-level diff for Japanese text comparison                  */
/* ------------------------------------------------------------------ */
interface CharDiff {
  char: string;
  status: "match" | "miss" | "extra";
}

function diffChars(expected: string, actual: string): CharDiff[] {
  const norm = (s: string) => s.replace(/[\s、。？！?!.,]+/g, "");
  const exp = norm(expected);
  const act = norm(actual);

  // Simple LCS-based diff
  const m = exp.length;
  const n = act.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i]![j] =
        exp[i - 1] === act[j - 1]
          ? dp[i - 1]![j - 1]! + 1
          : Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
    }
  }

  // Backtrack to build diff
  const result: CharDiff[] = [];
  let i = m;
  let j = n;

  const stack: CharDiff[] = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && exp[i - 1] === act[j - 1]) {
      stack.push({ char: exp[i - 1]!, status: "match" });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i]![j - 1]! >= dp[i - 1]![j]!)) {
      stack.push({ char: act[j - 1]!, status: "extra" });
      j--;
    } else {
      stack.push({ char: exp[i - 1]!, status: "miss" });
      i--;
    }
  }

  while (stack.length > 0) {
    result.push(stack.pop()!);
  }

  return result;
}

function computeAccuracy(expected: string, actual: string): number {
  const diffs = diffChars(expected, actual);
  const matched = diffs.filter((d) => d.status === "match").length;
  const total = diffs.filter((d) => d.status !== "extra").length;
  return total > 0 ? Math.round((matched / total) * 100) : 0;
}

/* ------------------------------------------------------------------ */
/*  Step definitions                                                   */
/* ------------------------------------------------------------------ */
type ShadowStep = "listen" | "record" | "result";

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */
export default function PracticeShadowingView() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [step, setStep] = useState<ShadowStep>("listen");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Result state
  const [transcript, setTranscript] = useState("");
  const [language, setLanguage] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [charDiffs, setCharDiffs] = useState<CharDiff[]>([]);
  // Mora-level result from the MiraiGo AI platform; without it the score is the character comparison above.
  const [platform, setPlatform] = useState<PlatformPronunciation | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const model = useModelSpeech(0.9);

  const { isRecording, audioBlob, audioUrl, startRecording, stopRecording, reset, error: recordingError } =
    useVoiceRecorder({ autoStopMs: 15_000 });

  const sentence = shadowingSentences[currentIdx];

  // ── Speak the sentence: the AI platform's VOICEVOX voice, or the browser's voice when it is unavailable ──
  const handleSpeak = useCallback(async () => {
    if (!sentence) return;
    if (await model.speak(sentence.speakText)) return;

    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(sentence.speakText);
    utterance.lang = "ja-JP";
    utterance.rate = 0.85;

    // Prefer a Japanese voice
    const voices = synth.getVoices();
    const jaVoice = voices.find((v) => v.lang.startsWith("ja"));
    if (jaVoice) utterance.voice = jaVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synth.speak(utterance);
  }, [model, sentence]);

  // ── Move to record step ──
  const handleReadyToRecord = useCallback(() => {
    setStep("record");
    setError(null);
    reset();
  }, [reset]);

  // ── Analyze recording ──
  const handleAnalyze = useCallback(async () => {
    if (!audioBlob || !sentence) return;
    setIsAnalyzing(true);
    setError(null);

    try {
      // The score comes from the AI platform (mora by mora); the legacy voice service only supplies the
      // language label, and is the fallback when the platform is not configured or fails.
      const [scored, labelled] = await Promise.allSettled([
        evaluateOnPlatform(audioBlob, sentence.japanese),
        predictAudio(audioBlob),
      ]);
      const label = labelled.status === "fulfilled" ? labelled.value : null;
      const platformScore = scored.status === "fulfilled" ? scored.value : null;

      if (!platformScore && !label) {
        setError(scored.status === "rejected" ? describePlatformError(scored.reason) : "Không thể kết nối tới Voice AI server.");
        return;
      }

      const heard = platformScore?.recognizedText ?? label?.transcript ?? "";
      setTranscript(heard);
      setLanguage(label?.language ?? "ja");
      setConfidence(label?.confidence ?? 0);
      setPlatform(platformScore);
      setAccuracy(platformScore ? Math.round(platformScore.scores.overall) : computeAccuracy(sentence.japanese, heard));
      setCharDiffs(diffChars(sentence.japanese, heard));
      setStep("result");
    } catch {
      setError("Không thể kết nối tới Voice AI server.");
    } finally {
      setIsAnalyzing(false);
    }
  }, [audioBlob, sentence]);

  // ── Navigation ──
  const handleNext = useCallback(() => {
    setCurrentIdx((prev) => (prev + 1) % shadowingSentences.length);
    setStep("listen");
    setError(null);
    reset();
    setCharDiffs([]);
    setPlatform(null);
  }, [reset]);

  const handlePrev = useCallback(() => {
    setCurrentIdx((prev) => (prev - 1 + shadowingSentences.length) % shadowingSentences.length);
    setStep("listen");
    setError(null);
    reset();
    setCharDiffs([]);
    setPlatform(null);
  }, [reset]);

  const handleRetry = useCallback(() => {
    setStep("listen");
    setError(null);
    reset();
    setCharDiffs([]);
    setPlatform(null);
  }, [reset]);

  const handlePlayback = useCallback(() => {
    if (audioUrl && audioRef.current) {
      audioRef.current.src = audioUrl;
      void audioRef.current.play().catch(() => setError("Không phát được bản ghi."));
    }
  }, [audioUrl]);

  const langInfo = language ? LANGUAGE_MAP[language] : null;

  if (!sentence) return null;

  const steps: { id: ShadowStep; label: string }[] = [
    { id: "listen", label: "Nghe mẫu" },
    { id: "record", label: "Nói theo" },
    { id: "result", label: "Kết quả" },
  ];
  const stepIdx = steps.findIndex((item) => item.id === step);
  const accuracyColor = accuracy >= 80 ? OK : accuracy >= 50 ? WARN : BAD;

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[680px] flex-col pb-12">
      <div className="border-b border-[var(--app-border)] pb-5">
        <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Shadowing</h1>
        <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">Nghe câu mẫu, nói lại theo, AI chấm từng mora.</p>
      </div>

      <div className="mt-6 flex items-center justify-between text-[13px] text-slate-500 dark:text-neutral-400">
        <span>
          <span className="font-semibold text-[var(--brand-deep)]">{sentence.level}</span> · Câu {currentIdx + 1} / {shadowingSentences.length}
        </span>
        <ol className="flex gap-4" aria-label="Các bước">
          {steps.map((item, idx) => (
            <li
              key={item.id}
              aria-current={idx === stepIdx ? "step" : undefined}
              className={cn(idx === stepIdx ? "font-semibold text-slate-950 dark:text-white" : idx < stepIdx ? "text-slate-500" : "text-slate-300 dark:text-neutral-600")}
            >
              {idx + 1}. {item.label}
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-2 h-px bg-[var(--app-border)]">
        <div className="h-px bg-[var(--brand)] transition-[width] duration-300" style={{ width: `${((currentIdx + 1) / shadowingSentences.length) * 100}%` }} />
      </div>

      <div className="mt-12 text-center">
        <p lang="ja" className={`${jp} text-[30px] font-medium leading-[1.6] text-slate-950 dark:text-white`}>
          {sentence.japanese}
        </p>
        <p className="mt-2 text-[16px] text-slate-500 dark:text-neutral-400">{sentence.romaji}</p>
        <p className="mt-1 text-[15px] text-slate-600 dark:text-neutral-300">{sentence.meaning}</p>
        <button
          type="button"
          onClick={() => void handleSpeak()}
          className={cn(
            "mt-5 rounded-lg border border-[var(--app-border)] px-3 py-1.5 text-[14px] font-medium text-[var(--brand-deep)] transition hover:border-[var(--brand-border)]",
            (isSpeaking || model.state === "playing") && "border-[var(--brand)]",
          )}
        >
          {model.state === "loading" ? "Đang tạo giọng…" : isSpeaking || model.state === "playing" ? "Đang phát…" : "Nghe mẫu"}
        </button>
        {model.credit ? <p className="mt-2 text-[12px] text-slate-400">Giọng đọc: {model.credit}</p> : null}
      </div>

      {step === "record" ? (
        <div className="mt-10 flex flex-col items-center">
          <VoiceRecorderButton isRecording={isRecording} onStart={startRecording} onStop={stopRecording} disabled={isAnalyzing} />
          <p className="mt-3 text-[13px] text-slate-400" aria-live="polite">
            {isRecording ? "Đang thu âm · bấm để dừng" : isAnalyzing ? "Đang chấm…" : audioBlob ? "Đã thu xong" : "Bấm micro rồi nói theo câu mẫu"}
          </p>
        </div>
      ) : null}

      {recordingError || error ? (
        <p role="alert" className="mt-6 text-center text-[14px]" style={{ color: BAD }}>
          {recordingError ?? error}
        </p>
      ) : null}

      {step === "result" ? (
        <div className="mt-10 border-t border-[var(--app-border)] pt-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Kết quả</h2>
            <p className="text-[28px] font-bold tabular-nums" style={{ color: accuracyColor }}>
              {accuracy}
              <span className="text-[15px] font-semibold">%</span>
            </p>
          </div>
          <p lang="ja" className={`${jp} mt-2 text-[22px] leading-[1.9] tracking-wide`}>
            {charDiffs.map((d, idx) => (
              <span
                key={idx}
                style={{
                  color: d.status === "match" ? undefined : d.status === "miss" ? BAD : WARN,
                  textDecoration: d.status === "miss" ? "line-through" : d.status === "extra" ? "underline" : "none",
                }}
                className={d.status === "match" ? "text-slate-950 dark:text-white" : "font-semibold"}
              >
                {d.char}
              </span>
            ))}
          </p>
          <p className="mt-1 text-[12px] text-slate-400">
            <span style={{ color: BAD }}>Gạch ngang</span> là chữ thiếu · <span style={{ color: WARN }}>gạch dưới</span> là chữ thừa
          </p>
          {platform ? (
            <div className="mt-4">
              <p className="text-[15px] tabular-nums text-slate-700 dark:text-neutral-200">
                Theo mora: <span className="font-semibold">{platform.counts.matched}/{platform.counts.morae}</span> đúng
                {platform.counts.omitted ? ` · thiếu ${platform.counts.omitted}` : ""}
                {platform.counts.substituted ? ` · sai ${platform.counts.substituted}` : ""}
                {platform.counts.inserted ? ` · thừa ${platform.counts.inserted}` : ""}
                <span className="mx-2 text-slate-300">·</span>
                Chính xác <span className="font-semibold">{Math.round(platform.scores.accuracy)}</span>
                <span className="mx-2 text-slate-300">·</span>
                Đầy đủ <span className="font-semibold">{Math.round(platform.scores.completeness)}</span>
                {platform.speechRateMoraePerSecond ? (
                  <span className="ml-2 text-[13px] text-slate-400">{platform.speechRateMoraePerSecond.toFixed(1)} mora/giây</span>
                ) : null}
              </p>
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
              <ul className="mt-3 space-y-2 text-[14px] text-slate-600 dark:text-neutral-300">
                {platform.words
                  .filter((word) => word.status !== "ok")
                  .flatMap((word) => word.issues.map((issue) => ({ word: word.text, message: describeIssue(issue) })))
                  .slice(0, 5)
                  .map((issue, index) => (
                    <li key={index}>
                      <span lang="ja" className={`${jp} font-medium`}>{issue.word}</span>: {issue.message}
                    </li>
                  ))}
              </ul>
              <p className="mt-3 text-[12px] text-slate-400">Điểm chỉ là chỉ dẫn để luyện thêm, hệ thống chưa đánh giá âm nhấn hay ngữ điệu.</p>
            </div>
          ) : null}
          <dl className="mt-4 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)] text-[15px]">
            <div className="flex gap-6 py-3">
              <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">AI nghe được</dt>
              <dd lang="ja" className={`${jp} text-slate-950 dark:text-white`}>
                {transcript || "(không nghe rõ)"}
              </dd>
            </div>
            {platform && confidence === 0 ? null : (
            <div className="flex gap-6 py-3">
              <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">Ngôn ngữ</dt>
              <dd className="font-medium" style={{ color: language === "ja" ? OK : BAD }}>
                {language === "ja" ? "Tiếng Nhật" : (langInfo?.label ?? language.toUpperCase())}
                <span className="ml-2 text-[13px] font-normal text-slate-400">{(confidence * 100).toFixed(0)}% tin cậy</span>
              </dd>
            </div>
            )}
          </dl>
        </div>
      ) : null}

      <div className="mt-8 flex items-center gap-1">
        <button type="button" onClick={handlePrev} className={textButton}>
          ← Câu trước
        </button>
        {step === "result" ? (
          <>
            <button type="button" onClick={handlePlayback} className={textButton}>
              Nghe bản ghi
            </button>
            <button type="button" onClick={handleRetry} className={textButton}>
              Làm lại
            </button>
          </>
        ) : step === "record" && audioBlob ? (
          <button type="button" onClick={handlePlayback} className={textButton}>
            Nghe bản ghi
          </button>
        ) : null}
        <div className="ml-auto flex items-center gap-1">
          {step === "listen" ? (
            <>
              <button type="button" onClick={handleNext} className={textButton}>
                Bỏ qua
              </button>
              <button type="button" onClick={handleReadyToRecord} className={primaryButton}>
                Nói theo →
              </button>
            </>
          ) : step === "record" ? (
            <button type="button" onClick={() => void handleAnalyze()} disabled={!audioBlob || isAnalyzing} className={primaryButton}>
              {isAnalyzing ? "Đang chấm…" : "Chấm điểm"}
            </button>
          ) : (
            <button type="button" onClick={handleNext} className={primaryButton}>
              Câu tiếp →
            </button>
          )}
        </div>
      </div>

      <audio ref={audioRef} hidden />
    </div>
  );
}
