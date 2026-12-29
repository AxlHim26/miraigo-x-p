import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/features/web/styles/cn";

import { describePlatformError, transcribeOnPlatform } from "./ai-pronunciation";
import { useTranscriptHistory } from "./transcript-history";
import { predictAudioStream } from "./voice-ai.service";
import type { VoiceStreamEvent } from "./voice-ai.types";
import { LANGUAGE_MAP } from "./voice-ai.types";

interface TranscriptChunk {
  id: number;
  text: string;
  language: string;
  /** Seconds into the recording; only the AI platform reports them. */
  start?: number;
  end?: number;
}

const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

const srtTime = (seconds: number) => {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const part = (value: number, size: number) => String(value).padStart(size, "0");
  return `${part(Math.floor(ms / 3_600_000), 2)}:${part(Math.floor(ms / 60_000) % 60, 2)}:${part(Math.floor(ms / 1000) % 60, 2)},${part(ms % 1000, 3)}`;
};

type PlatformSegment = { start: number; end: number; text: string; words?: { text: string; start: number; end: number }[] | null | undefined };

/** One line per sentence: the platform often returns a whole recording as a single segment, but it also times every word. */
function toSentences(segments: readonly PlatformSegment[], language: string): TranscriptChunk[] {
  const lines: Omit<TranscriptChunk, "id">[] = [];
  for (const segment of segments) {
    const words = segment.words ?? [];
    if (!words.length) {
      if (segment.text.trim()) lines.push({ text: segment.text.trim(), language, start: segment.start, end: segment.end });
      continue;
    }
    let text = "";
    let start = words[0]!.start;
    words.forEach((word, index) => {
      text += word.text;
      if (/[。！？!?]$/u.test(word.text.trim()) || index === words.length - 1) {
        if (text.trim()) lines.push({ text: text.trim(), language, start, end: word.end });
        text = "";
        start = words[index + 1]?.start ?? word.end;
      }
    });
  }
  return lines.map((line, index) => ({ ...line, id: index + 1 }));
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export default function PracticeTranscribeView() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [chunks, setChunks] = useState<TranscriptChunk[]>([]);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(-1);
  const [info, setInfo] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const history = useTranscriptHistory((state) => state.items);
  const addHistory = useTranscriptHistory((state) => state.add);
  const removeHistory = useTranscriptHistory((state) => state.remove);
  const clearHistory = useTranscriptHistory((state) => state.clear);
  // A run is saved once, when it finishes; a transcription reopened from the history is not saved again.
  const saved = useRef(true);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLOListElement>(null);

  // The uploaded file can be played back next to its text; the object URL is released when it changes.
  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  useEffect(() => {
    if (!isDone || saved.current || chunks.length === 0 || !fileName) return;
    saved.current = true;
    addHistory({ fileName, size: fileSize, info, lines: chunks });
  }, [addHistory, chunks, fileName, fileSize, info, isDone]);

  const openFromHistory = useCallback((entryId: string) => {
    const entry = useTranscriptHistory.getState().items.find((item) => item.id === entryId);
    if (!entry) return;
    saved.current = true;
    setAudioUrl(null);
    setPlaying(-1);
    setFileName(entry.fileName);
    setFileSize(entry.size);
    setInfo(entry.info);
    setChunks(entry.lines);
    setProgress(100);
    setStatusMsg("Hoàn tất");
    setError(null);
    setIsDone(true);
  }, []);

  const processFile = useCallback(async (file: File) => {
    saved.current = false;
    setAudioUrl(URL.createObjectURL(file));
    setPlaying(-1);
    setInfo(null);
    setFileName(file.name);
    setFileSize(file.size);
    setIsProcessing(true);
    setProgress(0);
    setChunks([]);
    setIsDone(false);
    setError(null);
    setStatusMsg("Đang gửi file…");

    try {
      // The AI platform gives the text with times; without it the earlier voice service is used.
      try {
        const result = await transcribeOnPlatform(file);
        if (result) {
          setChunks(toSentences(result.segments, result.language ?? "ja"));
          setInfo(
            `${clock(result.durationSeconds)} · xử lý ${(result.meta.processingMs / 1000).toFixed(1)} giây · ${result.meta.model}`,
          );
          setIsDone(true);
          setProgress(100);
          setStatusMsg("Hoàn tất");
          return;
        }
      } catch (platformError) {
        setStatusMsg(`${describePlatformError(platformError)} Đang thử dịch vụ dự phòng…`);
      }

      let chunkId = 0;
      await predictAudioStream(file, (event: VoiceStreamEvent) => {
        if (event.message) setStatusMsg(event.message);
        if (event.progress !== undefined) setProgress(event.progress);

        if (event.step === "chunk_done" && event.text) {
          chunkId++;
          setChunks((prev) => [
            ...prev,
            { id: chunkId, text: event.text!, language: event.language ?? "??" },
          ]);
          // Auto-scroll
          setTimeout(() => {
            scrollRef.current?.scrollTo({
              top: scrollRef.current.scrollHeight,
              behavior: "smooth",
            });
          }, 50);
        }

        if (event.step === "done") {
          setIsDone(true);
          setProgress(100);
        }

        if (event.step === "error") {
          setError(event.message ?? "Unknown error");
        }
      });
    } catch {
      setError("Không thể kết nối tới Voice AI server.");
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      if (e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        if (file) processFile(file);
      }
    },
    [processFile],
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        const file = e.target.files[0];
        if (file) processFile(file);
      }
    },
    [processFile],
  );

  const handleCopy = useCallback(() => {
    const fullText = chunks.map((c) => c.text).join("\n");
    void navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [chunks]);

  // Language stats
  const langStats = chunks.reduce(
    (acc, c) => {
      acc[c.language] = (acc[c.language] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const busy = isProcessing;
  const fullText = chunks.map((c) => c.text).join("\n");
  const timed = chunks.length > 0 && chunks.every((chunk) => chunk.start !== undefined);
  const playable = timed && audioUrl !== null;
  const baseName = (fileName ?? "transcript").replace(/\.[^.]+$/, "");

  const playFrom = (index: number) => {
    const audio = audioRef.current;
    const chunk = chunks[index];
    if (!audio || chunk?.start === undefined) return;
    audio.currentTime = chunk.start;
    void audio.play();
  };

  const handleTimeUpdate = () => {
    const time = audioRef.current?.currentTime ?? 0;
    setPlaying(chunks.findIndex((chunk) => chunk.start !== undefined && chunk.end !== undefined && time >= chunk.start && time < chunk.end));
  };

  const downloadSrt = () =>
    download(
      `${baseName}.srt`,
      chunks.map((chunk, index) => `${index + 1}\n${srtTime(chunk.start ?? 0)} --> ${srtTime(chunk.end ?? chunk.start ?? 0)}\n${chunk.text}\n`).join("\n"),
    );

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[760px] flex-col pb-12">
      <div className="border-b border-[var(--app-border)] pb-5">
        <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Gỡ băng AI</h1>
        <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">Tải lên file âm thanh, AI chép lại thành văn bản có mốc thời gian. Bấm một đoạn để nghe lại, tải về .txt hoặc .srt.</p>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => !busy && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !busy) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "mt-8 flex cursor-pointer items-center gap-5 rounded-xl border border-dashed px-6 py-6 transition",
          isDragOver ? "border-[var(--brand)] bg-[var(--brand-soft)]" : "border-[var(--app-border)] hover:border-[var(--brand-border)]",
          busy && "cursor-default opacity-60",
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-semibold text-slate-950 dark:text-white">
            {fileName ?? "Kéo thả file âm thanh vào đây"}
          </span>
          <span className="mt-0.5 block text-[13px] text-slate-500 dark:text-neutral-400">
            {fileName ? `${(fileSize / 1024 / 1024).toFixed(2)} MB` : "wav, mp3, webm, ogg, m4a"}
          </span>
        </span>
        <span className="shrink-0 rounded-lg bg-[var(--brand)] px-4 py-2.5 text-[14px] font-semibold text-white">
          {fileName ? "Chọn file khác" : "Chọn file"}
        </span>
        <input ref={inputRef} type="file" accept="audio/*" hidden onChange={handleFileInput} />
      </div>

      {busy || statusMsg ? (
        <div className="mt-6">
          <div className="flex justify-between text-[13px] text-slate-500 dark:text-neutral-400">
            <span aria-live="polite">{isDone ? "Hoàn tất" : statusMsg.replace(/^\S*\s/, "") || statusMsg}</span>
            <span className="tabular-nums">{progress}%</span>
          </div>
          <div className="mt-2 h-px bg-[var(--app-border)]">
            <div className="h-px bg-[var(--brand)] transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-4 text-[14px] text-[#B23A3A]">
          {error}
        </p>
      ) : null}

      {chunks.length > 0 ? (
        <section className="mt-10" aria-labelledby="transcript-title">
          <div className="flex items-baseline justify-between">
            <h2 id="transcript-title" className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">
              Văn bản · {chunks.length} đoạn
              {isDone
                ? Object.entries(langStats)
                    .map(([lang, count]) => ` · ${LANGUAGE_MAP[lang]?.label ?? lang.toUpperCase()} ${Math.round((count / chunks.length) * 100)}%`)
                    .join("")
                : ""}
            </h2>
            <div className="flex gap-4 text-[13px] font-semibold text-[var(--brand-deep)]">
              <button type="button" onClick={handleCopy} disabled={!fullText} className="hover:underline">
                {copied ? "Đã sao chép" : "Sao chép"}
              </button>
              <button type="button" onClick={() => download(`${baseName}.txt`, fullText)} disabled={!fullText} className="hover:underline">
                Tải .txt
              </button>
              {timed ? (
                <button type="button" onClick={downloadSrt} className="hover:underline">
                  Tải .srt
                </button>
              ) : null}
            </div>
          </div>
          {info ? <p className="mt-1 text-[12px] text-slate-400">{info}</p> : null}
          {audioUrl && playable ? (
            <audio ref={audioRef} src={audioUrl} controls onTimeUpdate={handleTimeUpdate} className="mt-3 h-9 w-full" />
          ) : null}
          <ol ref={scrollRef} className="mt-2 max-h-[520px] divide-y divide-[var(--app-border)] overflow-y-auto border-y border-[var(--app-border)]">
            {chunks.map((chunk, idx) => (
              <li
                key={chunk.id}
                className={cn("flex gap-5 py-3", idx === playing && "bg-[var(--brand-soft)]", playable && "cursor-pointer")}
                onClick={playable ? () => playFrom(idx) : undefined}
                title={playable ? "Bấm để nghe đoạn này" : undefined}
              >
                <span className="w-10 shrink-0 pt-0.5 text-[12px] tabular-nums text-slate-400">
                  {chunk.start !== undefined ? clock(chunk.start) : idx + 1}
                </span>
                <span lang={chunk.language} className="flex-1 font-['Noto_Sans_JP',sans-serif] text-[16px] leading-[1.8] text-slate-900 dark:text-neutral-100">
                  {chunk.text}
                </span>
                <span className="w-8 shrink-0 pt-1 text-right text-[11px] font-semibold uppercase text-slate-400">{chunk.language}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {history.length > 0 ? (
        <section className="mt-12" aria-labelledby="transcript-history">
          <div className="flex items-baseline justify-between">
            <h2 id="transcript-history" className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">
              Lịch sử gần đây · {history.length}/10
            </h2>
            <button type="button" onClick={clearHistory} className="text-[13px] font-semibold text-slate-500 hover:text-[#B23A3A]">
              Xoá tất cả
            </button>
          </div>
          <ul className="mt-2 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
            {history.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 py-2.5">
                <button type="button" onClick={() => openFromHistory(entry.id)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-[15px] font-medium text-slate-900 dark:text-neutral-100">{entry.fileName}</span>
                  <span className="block truncate text-[12px] text-slate-400">
                    {new Date(entry.createdAt).toLocaleString("vi-VN")} · {entry.lines.length} đoạn
                    {entry.lines[0] ? ` · ${entry.lines[0].text.slice(0, 40)}` : ""}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => removeHistory(entry.id)}
                  aria-label={`Xoá ${entry.fileName} khỏi lịch sử`}
                  className="px-2 text-slate-400 hover:text-[#B23A3A]"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-slate-400">Chỉ lưu văn bản trong trình duyệt này, không lưu file âm thanh.</p>
        </section>
      ) : null}
    </div>
  );
}
