import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useMutation } from "@tanstack/react-query";
import * as React from "react";
import { useShallow } from "zustand/react/shallow";

import {
  annotateReadingLines,
  explainReadingWord,
  generateReadingExercise,
} from "./reading-service";
import { usePracticeStore } from "./practice-store";
import { useReadingLibrary } from "./reading-library";
import { useModelSpeech } from "@/features/web/practice/voice/use-model-speech";
import { type ProficiencyLevel, proficiencyLevelOptions } from "./agent";
import type {
  ReadingAnnotationItem,
  ReadingExercise,
  ReadingQuestion,
  ReadingWordExplanation,
} from "./reading";
import { cn } from "@/features/web/styles/cn";

const japaneseWordPattern = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々ヶヵー]/u;

const toWordKey = (word: string, context: string) => `${word}::${context}`;

const toScaledRem = (baseRem: number, scale: number) => `${(baseRem * scale).toFixed(3)}rem`;

type WordPopupState = {
  anchor: { top: number; left: number } | null;
  selectedWord: string;
  contextLine: string;
  loading: boolean;
  error: string | null;
  data: ReadingWordExplanation | null;
};

const defaultWordPopupState: WordPopupState = {
  anchor: null,
  selectedWord: "",
  contextLine: "",
  loading: false,
  error: null,
  data: null,
};

const WISH_MAX = 300;
const WISH_SUGGESTIONS = [
  "Bài đọc về đi mua sắm ở siêu thị",
  "Email xin nghỉ học gửi cho giáo viên",
  "Hội thoại ở nhà hàng, dùng thể lịch sự",
  "Thông báo của câu lạc bộ trong trường",
];

export default function PracticeReadingView() {
  const { proficiencyLevel, updateAgentSettings } = usePracticeStore(
    useShallow((state) => ({
      proficiencyLevel: state.agentSettings.proficiencyLevel,
      updateAgentSettings: state.updateAgentSettings,
    })),
  );

  const savedReadings = useReadingLibrary((state) => state.items);
  const saveReading = useReadingLibrary((state) => state.save);
  const removeReading = useReadingLibrary((state) => state.remove);
  const saveScore = useReadingLibrary((state) => state.setScore);
  // Read the passage aloud: the AI platform's VOICEVOX voice, or the browser's voice when it is unavailable.
  const narrator = useModelSpeech(0.95);
  const [browserSpeaking, setBrowserSpeaking] = React.useState(false);
  // The latest saved passage is shown again after a reload.
  const [exercise, setExercise] = React.useState<ReadingExercise | null>(() => useReadingLibrary.getState().items[0]?.exercise ?? null);
  const [selectedAnswers, setSelectedAnswers] = React.useState<Record<string, string>>({});
  const [explanationDialogQuestionId, setExplanationDialogQuestionId] = React.useState<
    string | null
  >(null);
  const [showRomaji, setShowRomaji] = React.useState(false);
  const [showTranslation, setShowTranslation] = React.useState(false);
  const [lineAnnotations, setLineAnnotations] = React.useState<ReadingAnnotationItem[]>([]);
  const [wordPopup, setWordPopup] = React.useState<WordPopupState>(defaultWordPopupState);
  const [wordCache, setWordCache] = React.useState<Record<string, ReadingWordExplanation>>({});
  const [fontScale, setFontScale] = React.useState(1);
  const [wish, setWish] = React.useState("");

  const generateMutation = useMutation({
    mutationFn: generateReadingExercise,
    onSuccess: (nextExercise) => {
      saveReading(nextExercise);
      setExercise(nextExercise);
      setSelectedAnswers({});
      setExplanationDialogQuestionId(null);
      setShowRomaji(false);
      setShowTranslation(false);
      setLineAnnotations([]);
      setWordPopup(defaultWordPopupState);
    },
  });

  const annotateMutation = useMutation({
    mutationFn: annotateReadingLines,
    onSuccess: (items) => {
      setLineAnnotations(items);
    },
  });

  const explainWordMutation = useMutation({
    mutationFn: ({ word, context }: { word: string; context: string }) =>
      explainReadingWord(word, context),
  });

  const buildLocalFallbackAnnotations = React.useCallback(
    (lines: string[]) =>
      lines.map((line) => ({
        line,
        romaji: line,
        translation: line,
      })),
    [],
  );

  const answeredCount = React.useMemo(() => Object.keys(selectedAnswers).length, [selectedAnswers]);

  const correctCount = React.useMemo(() => {
    if (!exercise) {
      return 0;
    }
    return exercise.questions.reduce((count, question) => {
      if (selectedAnswers[question.id] === question.correctOptionId) {
        return count + 1;
      }
      return count;
    }, 0);
  }, [exercise, selectedAnswers]);

  // Once every question is answered the result is kept with the saved passage.
  React.useEffect(() => {
    if (exercise && answeredCount === exercise.questions.length) {
      saveScore(exercise.id, correctCount, exercise.questions.length);
    }
  }, [answeredCount, correctCount, exercise, saveScore]);

  const handleListen = React.useCallback(async () => {
    if (!exercise) return;
    if (narrator.state !== "idle" || browserSpeaking) {
      narrator.stop();
      window.speechSynthesis?.cancel();
      setBrowserSpeaking(false);
      return;
    }
    const text = exercise.passageLines.join("");
    if (await narrator.speak(text)) return;
    const synth = window.speechSynthesis;
    if (!synth) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";
    utterance.rate = 0.9;
    utterance.onend = () => setBrowserSpeaking(false);
    utterance.onerror = () => setBrowserSpeaking(false);
    setBrowserSpeaking(true);
    synth.speak(utterance);
  }, [browserSpeaking, exercise, narrator]);

  const handleRetry = React.useCallback(() => {
    setSelectedAnswers({});
    setExplanationDialogQuestionId(null);
  }, []);

  const hasVisibleRomaji = React.useMemo(() => {
    if (!exercise) {
      return false;
    }
    return lineAnnotations.some((item, index) => {
      const line = exercise.passageLines[index] ?? "";
      return item?.romaji?.trim().length > 0 && item.romaji.trim() !== line.trim();
    });
  }, [exercise, lineAnnotations]);

  const hasVisibleTranslation = React.useMemo(() => {
    if (!exercise) {
      return false;
    }
    return lineAnnotations.some((item, index) => {
      const line = exercise.passageLines[index] ?? "";
      return item?.translation?.trim().length > 0 && item.translation.trim() !== line.trim();
    });
  }, [exercise, lineAnnotations]);

  const ensureAnnotation = React.useCallback(async () => {
    if (
      !exercise ||
      annotateMutation.isPending ||
      lineAnnotations.length >= exercise.passageLines.length
    ) {
      return;
    }
    try {
      await annotateMutation.mutateAsync(exercise.passageLines);
    } catch {
      setLineAnnotations(buildLocalFallbackAnnotations(exercise.passageLines));
    }
  }, [annotateMutation, buildLocalFallbackAnnotations, exercise, lineAnnotations.length]);

  const handleStartTest = React.useCallback(() => {
    generateMutation.mutate({ proficiencyLevel, instructions: wish });
  }, [generateMutation, proficiencyLevel, wish]);

  const handleOpenSaved = React.useCallback((saved: ReadingExercise) => {
    narrator.stop();
    window.speechSynthesis?.cancel();
    setBrowserSpeaking(false);
    setExercise(saved);
    setSelectedAnswers({});
    setExplanationDialogQuestionId(null);
    setShowRomaji(false);
    setShowTranslation(false);
    setLineAnnotations([]);
    setWordPopup(defaultWordPopupState);
  }, []);

  const handleRemoveSaved = React.useCallback(
    (id: string) => {
      removeReading(id);
      setExercise((current) => (current?.id === id ? null : current));
    },
    [removeReading],
  );

  const handleSelectOption = React.useCallback((questionId: string, optionId: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  }, []);

  const openExplanationDialog = React.useCallback((questionId: string) => {
    setExplanationDialogQuestionId(questionId);
  }, []);

  const closeExplanationDialog = React.useCallback(() => {
    setExplanationDialogQuestionId(null);
  }, []);

  const handleToggleRomaji = React.useCallback(async () => {
    const next = !showRomaji;
    setShowRomaji(next);
    if (next) {
      await ensureAnnotation();
    }
  }, [ensureAnnotation, showRomaji]);

  const handleToggleTranslation = React.useCallback(async () => {
    const next = !showTranslation;
    setShowTranslation(next);
    if (next) {
      await ensureAnnotation();
    }
  }, [ensureAnnotation, showTranslation]);

  const handleLevelChange = React.useCallback(
    (value: string) => {
      updateAgentSettings({
        proficiencyLevel: value as ProficiencyLevel,
      });
    },
    [updateAgentSettings],
  );

  const closeWordPopup = React.useCallback(() => {
    setWordPopup(defaultWordPopupState);
    if (typeof window !== "undefined") {
      window.getSelection()?.removeAllRanges();
    }
  }, []);

  const openWordPopup = React.useCallback(
    async (event: React.MouseEvent<HTMLElement>, contextLine: string) => {
      const selectedRaw = typeof window !== "undefined" ? window.getSelection()?.toString() : "";
      const selectedWord =
        selectedRaw?.trim().replace(/[「」『』【】（）()、。！？!?・….,]/g, "") ?? "";

      if (!selectedWord || selectedWord.length > 24 || !japaneseWordPattern.test(selectedWord)) {
        return;
      }

      const anchor = {
        top: event.clientY + 14,
        left: event.clientX + 10,
      };

      const cacheKey = toWordKey(selectedWord, contextLine);
      const cached = wordCache[cacheKey];

      if (cached) {
        setWordPopup({
          anchor,
          selectedWord,
          contextLine,
          loading: false,
          error: null,
          data: cached,
        });
        return;
      }

      setWordPopup({
        anchor,
        selectedWord,
        contextLine,
        loading: true,
        error: null,
        data: null,
      });

      try {
        const result = await explainWordMutation.mutateAsync({
          word: selectedWord,
          context: contextLine,
        });

        setWordCache((prev) => ({
          ...prev,
          [cacheKey]: result,
        }));

        setWordPopup({
          anchor,
          selectedWord,
          contextLine,
          loading: false,
          error: null,
          data: result,
        });
      } catch (error) {
        setWordPopup({
          anchor,
          selectedWord,
          contextLine,
          loading: false,
          error: error instanceof Error ? error.message : "Không thể tra từ lúc này.",
          data: null,
        });
      }
    },
    [explainWordMutation, wordCache],
  );

  const explanationQuestion = React.useMemo(
    () =>
      exercise?.questions.find((question) => question.id === explanationDialogQuestionId) ?? null,
    [exercise, explanationDialogQuestionId],
  );
  const explanationAnswer = explanationQuestion
    ? selectedAnswers[explanationQuestion.id]
    : undefined;
  const explanationIsCorrect =
    explanationQuestion && explanationAnswer
      ? explanationAnswer === explanationQuestion.correctOptionId
      : false;

  const toggleClass = (active: boolean) =>
    cn(
      "rounded-md px-2.5 py-1.5 text-[13px] font-medium transition disabled:opacity-40",
      active ? "bg-[var(--app-surface-2)] text-slate-950 dark:text-white" : "text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white",
    );
  const changeFont = (delta: number) =>
    setFontScale((value) => Math.min(1.5, Math.max(0.85, Math.round((value + delta) * 100) / 100)));

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1000px] flex-col pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--app-border)] pb-5">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Luyện đọc</h1>
          <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">AI tạo một bài đọc và câu hỏi theo trình độ và yêu cầu của bạn.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[14px]">
          <label className="flex items-center gap-2 text-slate-500 dark:text-neutral-400">
            Trình độ
            <select
              value={proficiencyLevel}
              onChange={(event) => handleLevelChange(event.target.value)}
              className="rounded-md border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-1.5 text-slate-900 dark:text-white"
            >
              {proficiencyLevelOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={handleStartTest}
            disabled={generateMutation.isPending}
            className="h-10 rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-50"
          >
            {generateMutation.isPending ? "Đang tạo bài…" : exercise ? "Tạo bài mới" : "Tạo bài đọc"}
          </button>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-3">
        <label htmlFor="reading-wish" className="text-[13px] font-semibold text-slate-700 dark:text-neutral-200">
          Yêu cầu thêm cho AI <span className="font-normal text-slate-400">(không bắt buộc)</span>
        </label>
        <textarea
          id="reading-wish"
          value={wish}
          onChange={(event) => setWish(event.target.value.slice(0, WISH_MAX))}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !generateMutation.isPending) {
              event.preventDefault();
              handleStartTest();
            }
          }}
          rows={2}
          placeholder="Ví dụ: bài đọc về một quán ramen ở Tokyo, có dùng mẫu ～ながら, nhân vật là sinh viên du học"
          className="mt-1.5 w-full resize-y rounded-md border border-[var(--app-border)] bg-transparent px-3 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 dark:text-white"
        />
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {WISH_SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => setWish(suggestion)}
              className="rounded-full border border-[var(--app-border)] px-2.5 py-1 text-[12px] text-slate-600 transition hover:border-[var(--brand)] hover:text-[var(--brand-deep)] dark:text-neutral-300"
            >
              {suggestion}
            </button>
          ))}
          <span className="ml-auto text-[12px] text-slate-400">
            {wish.length}/{WISH_MAX} · Ctrl+Enter để tạo
          </span>
        </div>
      </div>

      {generateMutation.isError ? (
        <p className="mt-4 text-[14px] text-[#B23A3A]">
          {generateMutation.error instanceof Error ? generateMutation.error.message : "Không thể tạo đề đọc."}
        </p>
      ) : null}

      {savedReadings.length ? (
        <section className="mt-5" aria-label="Bài đọc đã lưu">
          <h2 className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">
            Đã lưu tự động · {savedReadings.length} bài
          </h2>
          <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {savedReadings.map(({ exercise: saved, savedAt, score }) => (
              <li
                key={saved.id}
                className={cn(
                  "flex shrink-0 items-center rounded-lg border text-[14px]",
                  saved.id === exercise?.id ? "border-[var(--brand)]" : "border-[var(--app-border)]",
                )}
              >
                <button
                  type="button"
                  onClick={() => handleOpenSaved(saved)}
                  title={new Date(savedAt).toLocaleString("vi-VN")}
                  className="max-w-[220px] truncate px-3 py-1.5 text-left text-slate-800 dark:text-neutral-100"
                >
                  <span className="mr-2 text-[12px] font-semibold text-[var(--brand-deep)]">{saved.level}</span>
                  <span lang="ja">{saved.title}</span>
                  {score ? (
                    <span className="ml-2 text-[12px] tabular-nums text-slate-400">
                      {score.correct}/{score.total}
                    </span>
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveSaved(saved.id)}
                  aria-label={`Xoá bài ${saved.title}`}
                  className="px-2 py-1.5 text-slate-400 hover:text-[#B23A3A]"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!exercise ? (
        <div className="py-24 text-center">
          {generateMutation.isPending ? (
            <p className="flex items-center justify-center gap-2 text-[15px] text-slate-500">
              <CircularProgress size={14} /> AI đang soạn bài đọc…
            </p>
          ) : (
            <>
              <p className="text-[17px] font-semibold text-slate-900 dark:text-white">Chưa có bài đọc</p>
              <p className="mx-auto mt-1 max-w-[420px] text-[15px] text-slate-500 dark:text-neutral-400">
                Chọn trình độ rồi bấm “Tạo bài đọc”. Trong bài, nhấp đúp vào một từ tiếng Nhật để xem nghĩa.
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[13px] text-slate-400">
                {exercise.level} · Đã làm {answeredCount}/{exercise.questions.length} câu
              </p>
              <h2 lang="ja" className="mt-1 font-['Noto_Sans_JP',sans-serif] text-[22px] font-bold text-slate-950 dark:text-white">
                {exercise.title}
              </h2>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => void handleListen()} className={toggleClass(narrator.state !== "idle" || browserSpeaking)}>
                {narrator.state === "loading" ? "Đang tạo giọng…" : narrator.state === "playing" || browserSpeaking ? "Dừng" : "Nghe bài"}
              </button>
              <button type="button" onClick={() => void handleToggleRomaji()} disabled={annotateMutation.isPending} aria-pressed={showRomaji} className={toggleClass(showRomaji)}>
                Romaji
              </button>
              <button type="button" onClick={() => void handleToggleTranslation()} disabled={annotateMutation.isPending} aria-pressed={showTranslation} className={toggleClass(showTranslation)}>
                Dịch
              </button>
              <span className="mx-2 h-4 w-px bg-[var(--app-border)]" aria-hidden="true" />
              <button type="button" onClick={() => changeFont(-0.1)} aria-label="Giảm cỡ chữ" className={toggleClass(false)}>
                A−
              </button>
              <span className="w-10 text-center text-[12px] tabular-nums text-slate-400">{Math.round(fontScale * 100)}%</span>
              <button type="button" onClick={() => changeFont(0.1)} aria-label="Tăng cỡ chữ" className={toggleClass(false)}>
                A+
              </button>
            </div>
          </div>

          <article className="mt-5 space-y-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-6 py-6 sm:px-8">
            {exercise.passageLines.map((line, index) => {
              const annotation = lineAnnotations[index];
              const romajiText = annotation?.romaji?.trim() ?? "";
              const translationText = annotation?.translation?.trim() ?? "";
              const hasRomaji = romajiText.length > 0 && romajiText !== line.trim();
              const hasTranslation = translationText.length > 0 && translationText !== line.trim();
              return (
                <div key={`${exercise.id}-line-${index}`}>
                  <p
                    lang="ja"
                    className="font-['Noto_Sans_JP',sans-serif] leading-[2] text-slate-950 dark:text-neutral-100"
                    style={{ fontSize: toScaledRem(1.1, fontScale) }}
                    onDoubleClick={(event) => void openWordPopup(event, line)}
                  >
                    {line}
                  </p>
                  {showRomaji && hasRomaji ? (
                    <p className="leading-6 text-slate-400" style={{ fontSize: toScaledRem(0.8, fontScale) }}>
                      {romajiText}
                    </p>
                  ) : null}
                  {showTranslation && hasTranslation ? (
                    <p className="mt-1 border-l-2 border-[var(--brand-border)] pl-3 text-slate-600 dark:text-neutral-400" style={{ fontSize: toScaledRem(0.95, fontScale) }}>
                      {translationText}
                    </p>
                  ) : null}
                </div>
              );
            })}
            {annotateMutation.isPending ? (
              <p className="flex items-center gap-2 text-[13px] text-slate-400">
                <CircularProgress size={12} /> Đang lấy romaji và bản dịch…
              </p>
            ) : null}
            {!annotateMutation.isPending && showRomaji && lineAnnotations.length > 0 && !hasVisibleRomaji ? (
              <p className="text-[13px] text-amber-600">Chưa lấy được romaji cho bài này, hãy tạo bài mới để thử lại.</p>
            ) : null}
            {!annotateMutation.isPending && showTranslation && lineAnnotations.length > 0 && !hasVisibleTranslation ? (
              <p className="text-[13px] text-amber-600">Chưa lấy được bản dịch cho bài này, hãy tạo bài mới để thử lại.</p>
            ) : null}
          </article>
          <p className="mt-2 text-[12px] text-slate-400">Nhấp đúp vào một từ tiếng Nhật để xem nghĩa và ví dụ.</p>

          <div className="mt-10 flex items-baseline justify-between">
            <h2 className="text-[18px] font-semibold text-slate-950 dark:text-white">Câu hỏi</h2>
            <p className="flex items-baseline gap-4 text-[14px] tabular-nums text-slate-500 dark:text-neutral-400">
              {answeredCount > 0 ? (
                <button type="button" onClick={handleRetry} className="text-[13px] font-semibold text-[var(--brand-deep)] hover:underline">
                  Làm lại
                </button>
              ) : null}
              <span>
                Đúng <span className="font-semibold text-slate-900 dark:text-white">{correctCount}</span> / {exercise.questions.length}
              </span>
            </p>
          </div>
          <ol className="mt-3 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
            {exercise.questions.map((question, index) => (
              <ReadingQuestionCard
                key={question.id}
                number={index + 1}
                question={question}
                fontScale={fontScale}
                selectedOptionId={selectedAnswers[question.id]}
                onSelectOption={handleSelectOption}
                onOpenExplanation={openExplanationDialog}
              />
            ))}
          </ol>
        </>
      )}

      <Popover
        open={Boolean(wordPopup.anchor)}
        onClose={closeWordPopup}
        anchorReference="anchorPosition"
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        {...(wordPopup.anchor ? { anchorPosition: wordPopup.anchor } : {})}
        PaperProps={{
          className:
            "w-[min(92vw,360px)] rounded-2xl border border-[var(--app-border)] bg-[var(--app-card)] p-4",
        }}
      >
        <Stack spacing={1.2}>
          <Typography
            variant="subtitle1"
            fontWeight={700}
            sx={{ fontSize: toScaledRem(1, fontScale) }}
          >
            {wordPopup.selectedWord || "Tra từ"}
          </Typography>

          {wordPopup.loading ? (
            <div className="flex items-center gap-2 py-1 text-[var(--app-muted)]">
              <CircularProgress size={14} />
              <Typography variant="body2" sx={{ fontSize: toScaledRem(0.92, fontScale) }}>
                Đang tra nghĩa...
              </Typography>
            </div>
          ) : null}

          {wordPopup.error ? (
            <Alert
              severity="error"
              sx={{ "& .MuiAlert-message": { fontSize: toScaledRem(0.88, fontScale) } }}
            >
              {wordPopup.error}
            </Alert>
          ) : null}

          {!wordPopup.loading && wordPopup.data ? (
            <>
              <Typography
                variant="body2"
                className="text-[var(--app-muted)]"
                sx={{ fontSize: toScaledRem(0.9, fontScale) }}
              >
                Cách đọc: {wordPopup.data.reading}
              </Typography>
              <Typography
                variant="body2"
                className="leading-6 text-[var(--app-fg)]"
                sx={{ fontSize: toScaledRem(0.95, fontScale) }}
              >
                {wordPopup.data.meaningVi}
              </Typography>

              <Divider />

              <Typography
                variant="caption"
                className="font-semibold text-[var(--app-muted)]"
                sx={{ fontSize: toScaledRem(0.76, fontScale) }}
              >
                Ví dụ
              </Typography>
              <Typography
                variant="body2"
                className="leading-6 text-[var(--app-fg)]"
                sx={{ fontSize: toScaledRem(0.95, fontScale) }}
              >
                {wordPopup.data.exampleJa}
              </Typography>
              <Typography
                variant="body2"
                className="italic text-[var(--app-muted)]"
                sx={{ fontSize: toScaledRem(0.95, fontScale) }}
              >
                {wordPopup.data.exampleVi}
              </Typography>
            </>
          ) : null}
        </Stack>
      </Popover>

      <Dialog
        open={Boolean(explanationQuestion)}
        onClose={closeExplanationDialog}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          className: "rounded-2xl border border-[var(--app-border)] bg-[var(--app-card)]",
        }}
      >
        <DialogTitle className="border-b border-[var(--app-border)] pb-3">
          <Typography
            variant="subtitle1"
            fontWeight={700}
            sx={{ fontSize: toScaledRem(1, fontScale) }}
          >
            Giải thích chi tiết
          </Typography>
        </DialogTitle>

        <DialogContent className="space-y-3 py-4">
          {explanationQuestion ? (
            <>
              <Typography
                variant="body1"
                className="leading-7 text-[var(--app-fg)]"
                sx={{ fontSize: toScaledRem(1, fontScale) }}
              >
                {explanationQuestion.question}
              </Typography>

              <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3">
                <Typography
                  variant="caption"
                  className="text-[var(--app-muted)]"
                  sx={{ fontSize: toScaledRem(0.76, fontScale) }}
                >
                  Đáp án đúng
                </Typography>
                <Typography
                  variant="body2"
                  className="mt-1 text-[var(--app-fg)]"
                  sx={{ fontSize: toScaledRem(0.92, fontScale) }}
                >
                  {explanationQuestion.correctOptionId}.{" "}
                  {
                    explanationQuestion.options.find(
                      (option) => option.id === explanationQuestion.correctOptionId,
                    )?.text
                  }
                </Typography>
              </div>

              {explanationAnswer ? (
                <Typography
                  variant="caption"
                  className={explanationIsCorrect ? "text-emerald-500" : "text-rose-500"}
                  sx={{ fontSize: toScaledRem(0.78, fontScale) }}
                >
                  {explanationIsCorrect
                    ? "Bạn đã chọn đúng đáp án."
                    : `Bạn đã chọn ${explanationAnswer}. Hãy so sánh lại với đáp án đúng ở trên.`}
                </Typography>
              ) : null}

              <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3">
                <Typography
                  variant="caption"
                  className="font-semibold text-[var(--app-muted)]"
                  sx={{ fontSize: toScaledRem(0.76, fontScale) }}
                >
                  日本語
                </Typography>
                <Typography
                  variant="body2"
                  className="mt-1 leading-6 text-[var(--app-fg)]"
                  sx={{ fontSize: toScaledRem(0.95, fontScale) }}
                >
                  {explanationQuestion.explanationJa}
                </Typography>
              </div>

              <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3">
                <Typography
                  variant="caption"
                  className="font-semibold text-[var(--app-muted)]"
                  sx={{ fontSize: toScaledRem(0.76, fontScale) }}
                >
                  Tiếng Việt
                </Typography>
                <Typography
                  variant="body2"
                  className="mt-1 leading-6 text-[var(--app-fg)]"
                  sx={{ fontSize: toScaledRem(0.95, fontScale) }}
                >
                  {explanationQuestion.explanationVi}
                </Typography>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

type ReadingQuestionCardProps = {
  number: number;
  question: ReadingQuestion;
  fontScale: number;
  selectedOptionId: string | undefined;
  onSelectOption: (questionId: string, optionId: string) => void;
  onOpenExplanation: (questionId: string) => void;
};

function ReadingQuestionCard({ number, question, fontScale, selectedOptionId, onSelectOption, onOpenExplanation }: ReadingQuestionCardProps) {
  const hasAnswered = typeof selectedOptionId === "string";
  const answeredCorrectly = selectedOptionId === question.correctOptionId;

  return (
    <li className="py-5">
      <p className="flex gap-3 font-semibold leading-7 text-slate-950 dark:text-white" style={{ fontSize: toScaledRem(1, fontScale) }}>
        <span className="text-slate-400 tabular-nums">{number}.</span>
        <span lang="ja" className="font-['Noto_Sans_JP',sans-serif]">{question.question}</span>
      </p>
      <div className="mt-3 grid gap-1 pl-6">
        {question.options.map((option) => {
          const isSelected = selectedOptionId === option.id;
          const isCorrect = option.id === question.correctOptionId;
          const color = isSelected ? (isCorrect ? "#2E7D4F" : "#B23A3A") : hasAnswered && isCorrect ? "#2E7D4F" : undefined;
          return (
            <button
              key={`${question.id}-${option.id}`}
              type="button"
              onClick={() => onSelectOption(question.id, option.id)}
              className={cn(
                "flex items-baseline gap-3 rounded-lg border-l-2 px-3 py-2 text-left transition",
                color ? "" : "border-transparent text-slate-800 hover:bg-[var(--app-surface-2)] dark:text-neutral-200",
                (isSelected || (hasAnswered && isCorrect)) && "font-semibold",
              )}
              style={{ fontSize: toScaledRem(0.95, fontScale), color, borderLeftColor: color }}
            >
              <span className="text-[13px] text-slate-400">{option.id}</span>
              <span lang="ja" className="font-['Noto_Sans_JP',sans-serif]">{option.text}</span>
            </button>
          );
        })}
      </div>
      {hasAnswered ? (
        <div className="mt-2 flex items-center gap-4 pl-9 text-[13px]">
          <span style={{ color: answeredCorrectly ? "#2E7D4F" : "#B23A3A" }}>
            {answeredCorrectly ? "Chính xác." : `Chưa đúng, đáp án là ${question.correctOptionId}.`}
          </span>
          <button type="button" onClick={() => onOpenExplanation(question.id)} className="font-semibold text-[var(--brand-deep)] underline-offset-4 hover:underline">
            Xem giải thích
          </button>
        </div>
      ) : null}
    </li>
  );
}
