import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { getExamGeneration, importCommunityExam, startExamGeneration } from "@/features/practice/services/jlpt-service";
import { Panel, Segments, SubPage, primaryButton } from "@/features/web/account/account-shared";
import WebLink from "@/features/web/components/web-link";
import { useRouter } from "@/features/web/components/web-router";
import { cn } from "@/features/web/styles/cn";
import { ApiError } from "@/shared/utils/api-error";

const levels = ["N5", "N4", "N3", "N2", "N1"] as const;
type Level = (typeof levels)[number];
const secondaryButton =
  "inline-flex h-10 items-center justify-center rounded-lg border border-[var(--app-border)] px-4 text-[14px] font-semibold text-slate-700 transition hover:border-[var(--brand-border)] disabled:opacity-50 dark:text-neutral-200";

const getVocabRequirements = (level: string) => {
  if (level === "N5" || level === "N4") {
    return `- 9 câu Cách đọc Kanji.
- 6 câu Cách viết Kanji.
- 10 câu Điền từ vào văn cảnh.
- 5 câu Tìm từ đồng nghĩa.
- 5 câu Cách dùng từ.`;
  } else if (level === "N3") {
    return `- 8 câu Cách đọc Kanji.
- 6 câu Cách viết Kanji.
- 11 câu Điền từ vào văn cảnh.
- 5 câu Tìm từ đồng nghĩa.
- 5 câu Cách dùng từ.`;
  } else {
    return `- Tập trung vào cách đọc Kanji, điền từ, từ đồng nghĩa và cách dùng từ khó (khoảng 32 câu).`;
  }
};

const getGrammarRequirements = (level: string) => {
  if (level === "N5" || level === "N4") {
    return `- 15 câu Chọn ngữ pháp đúng.
- 5 câu Ghép câu dấu sao (*).
- 5 câu Điền từ vào đoạn văn.
- Đọc hiểu: 2 đoạn văn ngắn (mỗi đoạn 2 câu hỏi), 1 đoạn văn trung bình (3 câu hỏi).`;
  } else if (level === "N3") {
    return `- 13 câu Chọn ngữ pháp.
- 5 câu Ghép câu dấu sao (*).
- 5 câu Điền từ vào đoạn văn.
- Đọc hiểu: 2 đoạn văn ngắn, 2 đoạn trung bình, 1 đoạn dài (Kèm theo 16 câu hỏi trắc nghiệm chia đều).`;
  } else {
    return `- 22 câu ngữ pháp (chọn đáp án, dấu sao, điền vào đoạn văn).
- 21 câu đọc hiểu (đoạn văn ngắn, trung bình, dài, và so sánh 2 đoạn văn).`;
  }
};

const PROMPT_TEMPLATE_VOCAB = (
  level: string,
) => `Bạn là một chuyên gia ra đề thi JLPT tiếng Nhật. Hãy tạo PHẦN TỪ VỰNG (VOCABULARY) cho đề thi trình độ ${level} theo cấu trúc JSON nghiêm ngặt dưới đây. Tuyệt đối không giải thích thêm, chỉ in ra định dạng JSON hợp lệ.

Yêu cầu nội dung (Khoảng 35 câu):
${getVocabRequirements(level)}

Cấu trúc JSON BẮT BUỘC:
{
  "type": "VOCABULARY",
  "problems": [
    {
      "problemNumber": "1",
      "questions": [
        {
          "number": "1",
          "prompt": "新しいプロジェクトの【計画】を立てる。",
          "options": [
            {"key": "A", "text": "けいかく"},
            {"key": "B", "text": "けいがく"},
            {"key": "C", "text": "けいこう"},
            {"key": "D", "text": "けいか"}
          ],
          "correctAnswer": "A",
          "explanation": "計画 (けいかく) nghĩa là Kế hoạch."
        }
      ]
    }
  ]
}`;

const PROMPT_TEMPLATE_GRAMMAR = (
  level: string,
) => `Bạn là một chuyên gia ra đề thi JLPT tiếng Nhật. Hãy tạo PHẦN NGỮ PHÁP VÀ ĐỌC HIỂU (GRAMMAR_READING) cho đề thi trình độ ${level} theo cấu trúc JSON nghiêm ngặt dưới đây. Tuyệt đối không giải thích thêm, chỉ in ra định dạng JSON hợp lệ.

Yêu cầu nội dung (Khoảng 35-40 câu):
${getGrammarRequirements(level)}

Cấu trúc JSON BẮT BUỘC:
{
  "type": "GRAMMAR_READING",
  "problems": [
    {
      "problemNumber": "2",
      "questions": [
        {
          "number": "36",
          "prompt": "あしたは雨が _____ _____  __*__  _____ から、傘を持っていきます。",
          "passage": "Đoạn văn đọc hiểu (nếu là câu ngữ pháp đơn thuần thì không cần trường này).",
          "options": [
            {"key": "A", "text": "降る"},
            {"key": "B", "text": "そう"},
            {"key": "C", "text": "だ"},
            {"key": "D", "text": "に"}
          ],
          "correctAnswer": "C",
          "explanation": "Giải thích chi tiết."
        }
      ]
    }
  ]
}`;

type Job = Awaited<ReturnType<typeof getExamGeneration>>;

export default function JlptCommunityExamStudio() {
  const [level, setLevel] = useState<Level>("N5");
  const [jobId, setJobId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const job = useQuery({
    queryKey: ["jlpt", "ai-exam", jobId],
    enabled: jobId !== null,
    queryFn: ({ signal }) => getExamGeneration(jobId!, signal),
    refetchInterval: (query) => (query.state.data?.state === "RUNNING" || !query.state.data ? 3000 : false),
  });

  const generate = async () => {
    setError(null);
    setStarting(true);
    try {
      setJobId((await startExamGeneration(level)).id);
    } catch (err: unknown) {
      setError(err instanceof ApiError && err.status === 403
        ? "Chỉ admin hoặc giảng viên tạo được đề bằng AI."
        : err instanceof Error ? err.message : "Chưa bắt đầu tạo đề được.");
    } finally {
      setStarting(false);
    }
  };
  const reset = () => {
    setJobId(null);
    setError(null);
  };
  const busy = jobId !== null;

  return (
    <SubPage back={{ href: "/practice/jlpt", label: "Luyện thi JLPT" }} title="Tạo đề JLPT"
      subtitle="Đề mới sẽ chờ giảng viên duyệt trước khi học viên thấy.">
      <Panel className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-slate-600 dark:text-neutral-300">Cấp độ</span>
          <div className="flex flex-wrap gap-2">
            {levels.map((item) => (
              <button key={item} type="button" aria-pressed={level === item} disabled={busy} onClick={() => setLevel(item)}
                className={cn("h-10 w-14 rounded-lg border text-[15px] font-semibold transition disabled:opacity-60",
                  level === item
                    ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-white/10 dark:text-[var(--brand)]"
                    : "border-[var(--app-border)] text-slate-600 hover:border-[var(--brand-border)] dark:text-neutral-300")}>
                {item}
              </button>
            ))}
          </div>
        </div>
        <div className="border-t border-[var(--app-border)] pt-5">
          <AiExamPanel level={level} job={job.data} polling={busy} starting={starting} error={error} onGenerate={generate} onReset={reset} />
        </div>
      </Panel>

      <section className="overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)]">
        <button type="button" aria-expanded={manualOpen} onClick={() => setManualOpen((open) => !open)}
          className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-white/5">
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium text-slate-900 dark:text-white">Tự dán JSON từ AI khác</span>
            <span className="block text-[13px] text-slate-500 dark:text-neutral-400">Sao chép câu lệnh mẫu sang ChatGPT, Gemini… rồi dán kết quả vào đây.</span>
          </span>
          <ExpandMoreRoundedIcon className={cn("text-slate-400 transition", manualOpen && "rotate-180")} />
        </button>
        {manualOpen ? <ManualImport level={level} /> : null}
      </section>
    </SubPage>
  );
}

function AiExamPanel({ level, job, polling, starting, error, onGenerate, onReset }: {
  level: Level; job: Job | undefined; polling: boolean; starting: boolean; error: string | null;
  onGenerate: () => void; onReset: () => void;
}) {
  const lecturer = useCurrentUser().data?.role === "LECTURER";

  if (!polling) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium text-slate-900 dark:text-white">Tạo đề {level} bằng AI</p>
          <p className="text-[13px] text-slate-500 dark:text-neutral-400">AI soạn phần Từ vựng và Ngữ pháp · Đọc hiểu, mất khoảng 2–4 phút.</p>
          {error ? <p className="mt-2 text-[14px] text-[#B23A3A]">{error}</p> : null}
        </div>
        <button type="button" onClick={onGenerate} disabled={starting} className={cn(primaryButton, "gap-2")}>
          <AutoAwesomeRoundedIcon sx={{ fontSize: 18 }} />
          {starting ? "Đang bắt đầu…" : "Tạo đề"}
        </button>
      </div>
    );
  }
  if (!job || job.state === "RUNNING") {
    const percent = job && job.total ? Math.round((job.done / job.total) * 100) : 0;
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3 text-[14px]">
          <span className="font-medium text-slate-900 dark:text-white">{job ? job.step : "Đang bắt đầu…"}</span>
          {job ? <span className="text-slate-500">{job.done} / {job.total}</span> : null}
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
          <div className={cn("h-full rounded-full bg-[var(--brand)] transition-all", !job && "w-1/4 animate-pulse")}
            style={job ? { width: `${Math.max(4, percent)}%` } : undefined} />
        </div>
        <p className="text-[13px] text-slate-500 dark:text-neutral-400">Có thể rời trang này: đề vẫn được tạo tiếp trên máy chủ.</p>
      </div>
    );
  }
  if (job.state === "FAILED") {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <p className="min-w-0 flex-1 text-[14px] text-[#B23A3A]">{job.error ?? "Không tạo được đề."}</p>
        <button type="button" onClick={onReset} className={secondaryButton}>Thử lại</button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <CheckCircleRoundedIcon className="text-[#2F6B45] dark:text-[#9BD3AE]" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium text-slate-900 dark:text-white">Đã tạo đề {job.level} gồm {job.questions} câu</p>
        <p className="text-[13px] text-slate-500 dark:text-neutral-400">Đề đang chờ giảng viên duyệt.</p>
      </div>
      <button type="button" onClick={onReset} className={secondaryButton}>Tạo đề khác</button>
      {lecturer && job.examId ? <WebLink href={`/account/review/${job.examId}`} className={primaryButton}>Xem và duyệt</WebLink> : null}
    </div>
  );
}

const parts = ["Từ vựng", "Ngữ pháp · Đọc hiểu"] as const;

function ManualImport({ level }: { level: Level }) {
  const router = useRouter();
  const [part, setPart] = useState<(typeof parts)[number]>("Từ vựng");
  const [json, setJson] = useState({ "Từ vựng": "", "Ngữ pháp · Đọc hiểu": "" });
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const prompt = part === "Từ vựng" ? PROMPT_TEMPLATE_VOCAB(level) : PROMPT_TEMPLATE_GRAMMAR(level);
  const parse = (text: string) => {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return undefined;
    }
  };
  const valid = { "Từ vựng": parse(json["Từ vựng"]) !== undefined, "Ngữ pháp · Đọc hiểu": parse(json["Ngữ pháp · Đọc hiểu"]) !== undefined };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Không sao chép được. Hãy chọn và sao chép câu lệnh thủ công.");
    }
  };
  const submit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const result = await importCommunityExam({
        level,
        title: `Đề thi ${level} Full Test do AI tạo`,
        sections: [parse(json["Từ vựng"]), parse(json["Ngữ pháp · Đọc hiểu"])],
      });
      router.push(`/practice/jlpt/exam/${result.examId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Kết nối tới máy chủ thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 border-t border-[var(--app-border)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segments options={parts} value={part} onChange={(next) => { setPart(next); setCopied(false); }} />
        <span className="flex gap-3 text-[13px]">
          {parts.map((item) => (
            <span key={item} className={valid[item] ? "text-[#2F6B45] dark:text-[#9BD3AE]" : "text-slate-400"}>
              {valid[item] ? "✓" : "○"} {item}
            </span>
          ))}
        </span>
      </div>

      <div className="rounded-lg border border-[var(--app-border)] bg-slate-50 dark:bg-white/5">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--app-border)] px-3 py-2">
          <span className="text-[13px] font-medium text-slate-600 dark:text-neutral-300">1. Câu lệnh mẫu cho AI ({level})</span>
          <button type="button" onClick={() => void copy()}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-semibold text-[var(--brand-deep)] hover:bg-white dark:text-[var(--brand)] dark:hover:bg-white/10">
            <ContentCopyRoundedIcon sx={{ fontSize: 15 }} />{copied ? "Đã sao chép" : "Sao chép"}
          </button>
        </div>
        <pre className="max-h-40 overflow-auto whitespace-pre-wrap px-3 py-2 text-[12px] leading-5 text-slate-600 dark:text-neutral-300">{prompt}</pre>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-slate-600 dark:text-neutral-300">2. Dán JSON {part} mà AI trả về</span>
        <textarea rows={8} spellCheck={false} value={json[part]}
          onChange={(event) => { setError(null); setJson((current) => ({ ...current, [part]: event.target.value })); }}
          placeholder={part === "Từ vựng" ? '{ "type": "VOCABULARY", "problems": [...] }' : '{ "type": "GRAMMAR_READING", "problems": [...] }'}
          className="w-full resize-y rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 font-mono text-[13px] text-slate-900 outline-none focus:border-[var(--brand)] dark:text-white" />
        {json[part].trim() && !valid[part] ? <span className="text-[13px] text-[#B23A3A]">JSON chưa hợp lệ.</span> : null}
      </label>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {error ? <p className="mr-auto text-[14px] text-[#B23A3A]">{error}</p> : null}
        <button type="button" disabled={!valid["Từ vựng"] || !valid["Ngữ pháp · Đọc hiểu"] || submitting} onClick={() => void submit()} className={primaryButton}>
          {submitting ? "Đang tạo…" : "Ghép và tạo đề"}
        </button>
      </div>
    </div>
  );
}
