import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { BackLink } from "@/features/web/components/back-link";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from "@mui/material";
import { useRouter } from "@/features/web/components/web-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { getExamGeneration, importCommunityExam, startExamGeneration } from "@/features/practice/services/jlpt-service";
import WebLink from "@/features/web/components/web-link";
import { ApiError } from "@/shared/utils/api-error";

const steps = [
  "Chọn Cấp độ",
  "Tạo Từ Vựng (Vocab)",
  "Tạo Ngữ Pháp (Grammar)",
  "Xác nhận & Hoàn tất",
];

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

export default function JlptCommunityExamStudio() {
  const router = useRouter();
  const [activeStep, setActiveStep] = useState(0);
  const [level, setLevel] = useState("N4");
  const [jsonVocab, setJsonVocab] = useState("");
  const [jsonGrammar, setJsonGrammar] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const job = useQuery({
    queryKey: ["jlpt", "ai-exam", jobId],
    enabled: jobId !== null,
    queryFn: ({ signal }) => getExamGeneration(jobId!, signal),
    refetchInterval: (query) => (query.state.data?.state === "RUNNING" || !query.state.data ? 3000 : false),
  });

  const handleGenerate = async () => {
    setError(null);
    setStarting(true);
    try {
      setJobId((await startExamGeneration(level)).id);
    } catch (err: unknown) {
      setError(
        err instanceof ApiError && err.status === 403
          ? "Chỉ admin hoặc giảng viên tạo được đề bằng AI."
          : err instanceof Error ? err.message : "Chưa bắt đầu tạo đề được.",
      );
    } finally {
      setStarting(false);
    }
  };

  const handleNext = () => {
    setError(null);
    if (activeStep === 1) {
      try {
        JSON.parse(jsonVocab);
      } catch {
        setError("JSON Từ Vựng không hợp lệ. Vui lòng kiểm tra lại.");
        return;
      }
    }
    if (activeStep === 2) {
      try {
        JSON.parse(jsonGrammar);
      } catch {
        setError("JSON Ngữ Pháp không hợp lệ. Vui lòng kiểm tra lại.");
        return;
      }
    }
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setError(null);
    setActiveStep((prev) => prev - 1);
  };

  const handleCopyPrompt = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Không sao chép được. Bạn có thể chọn và sao chép câu lệnh thủ công.");
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const parsedVocab = JSON.parse(jsonVocab);
      const parsedGrammar = JSON.parse(jsonGrammar);

      const combinedData = {
        level: level,
        title: `Đề thi ${level} Full Test do AI tạo`,
        sections: [parsedVocab, parsedGrammar],
      };

      const result = await importCommunityExam(combinedData);
      router.push(`/practice/jlpt/exam/${result.examId}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Kết nối tới server thất bại.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Container maxWidth="md" className="animate-fade-in min-h-[calc(100vh-64px)] py-8">
      <BackLink href="/practice/jlpt" label="Luyện thi JLPT" className="mb-6" />

      <Typography variant="h4" fontWeight={800} className="mb-2 dark:text-white">
        Tạo đề JLPT cộng đồng
      </Typography>
      <Typography variant="body1" className="mb-8 text-slate-500">
        Chọn cấp độ rồi để AI soạn đề, hoặc tự dán JSON cho hai phần Từ vựng và Ngữ pháp – Đọc hiểu.
      </Typography>

      <Stepper activeStep={activeStep} className="mb-10" alternativeLabel>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Paper className="rounded-3xl border border-slate-200 bg-white/50 p-4 sm:p-8 shadow-sm backdrop-blur-md dark:border-slate-700 dark:bg-slate-800/50">
        {activeStep === 0 && (
          <Box className="flex flex-col items-center">
            <Typography variant="h6" className="mb-6">
              Bạn muốn tạo đề thi cấp độ nào?
            </Typography>
            <FormControl className="mb-8 w-full max-w-xs">
              <InputLabel>Cấp độ JLPT</InputLabel>
              <Select
                value={level}
                label="Cấp độ JLPT"
                onChange={(e) => setLevel(e.target.value as string)}
                className="rounded-xl"
              >
                <MenuItem value="N5">N5</MenuItem>
                <MenuItem value="N4">N4</MenuItem>
                <MenuItem value="N3">N3</MenuItem>
                <MenuItem value="N2">N2</MenuItem>
                <MenuItem value="N1">N1</MenuItem>
              </Select>
            </FormControl>
            <AiExamPanel
              job={job.data}
              polling={jobId !== null}
              starting={starting}
              error={error}
              onGenerate={handleGenerate}
              onReset={() => {
                setJobId(null);
                setError(null);
              }}
            />
            {jobId === null ? (
              <Button variant="text" onClick={handleNext} className="mt-4 rounded-xl font-semibold">
                Hoặc tự dán JSON từ AI khác →
              </Button>
            ) : null}
          </Box>
        )}

        {activeStep === 1 && (
          <Box>
            <Alert severity="info" className="mb-6 rounded-xl">
              1. Copy Prompt bên dưới và dán vào AI.
              <br />
              2. Chờ AI trả kết quả, copy phần JSON và dán vào ô nhập liệu bên dưới.
            </Alert>
            <Box className="relative mb-6">
              <TextField
                multiline
                fullWidth
                rows={8}
                value={PROMPT_TEMPLATE_VOCAB(level)}
                InputProps={{ readOnly: true }}
                className="rounded-xl bg-slate-50 dark:bg-slate-900"
              />
              <Button
                variant="contained"
                color={copied ? "success" : "primary"}
                startIcon={<ContentCopyIcon />}
                onClick={() => handleCopyPrompt(PROMPT_TEMPLATE_VOCAB(level))}
                className="absolute right-4 top-4 rounded-lg font-bold shadow-md"
              >
                {copied ? "Đã Copy" : "Copy Prompt"}
              </Button>
            </Box>
            <Typography variant="subtitle2" className="mb-2 font-bold dark:text-white">
              Dán JSON Từ Vựng vào đây:
            </Typography>
            <TextField
              multiline
              fullWidth
              rows={8}
              placeholder='{\n  "type": "VOCABULARY",\n  "problems": [...]\n}'
              value={jsonVocab}
              onChange={(e) => setJsonVocab(e.target.value)}
              className="mb-6 rounded-xl bg-slate-50 font-mono dark:bg-slate-900"
            />
            {error && (
              <Alert severity="error" className="mb-6 rounded-xl">
                {error}
              </Alert>
            )}
            <Box className="flex justify-between">
              <Button onClick={handleBack} variant="outlined" className="rounded-xl">
                Quay lại
              </Button>
              <Button
                onClick={handleNext}
                disabled={!jsonVocab.trim()}
                variant="contained"
                className="rounded-xl bg-indigo-600 font-bold"
              >
                Tiếp tục phần Ngữ Pháp
              </Button>
            </Box>
          </Box>
        )}

        {activeStep === 2 && (
          <Box>
            <Alert severity="info" className="mb-6 rounded-xl">
              Tương tự, hãy yêu cầu AI sinh tiếp phần NGỮ PHÁP & ĐỌC HIỂU và dán JSON vào đây.
            </Alert>
            <Box className="relative mb-6">
              <TextField
                multiline
                fullWidth
                rows={8}
                value={PROMPT_TEMPLATE_GRAMMAR(level)}
                InputProps={{ readOnly: true }}
                className="rounded-xl bg-slate-50 dark:bg-slate-900"
              />
              <Button
                variant="contained"
                color={copied ? "success" : "primary"}
                startIcon={<ContentCopyIcon />}
                onClick={() => handleCopyPrompt(PROMPT_TEMPLATE_GRAMMAR(level))}
                className="absolute right-4 top-4 rounded-lg font-bold shadow-md"
              >
                {copied ? "Đã Copy" : "Copy Prompt"}
              </Button>
            </Box>
            <Typography variant="subtitle2" className="mb-2 font-bold dark:text-white">
              Dán JSON Ngữ Pháp/Đọc hiểu vào đây:
            </Typography>
            <TextField
              multiline
              fullWidth
              rows={8}
              placeholder='{\n  "type": "GRAMMAR_READING",\n  "problems": [...]\n}'
              value={jsonGrammar}
              onChange={(e) => setJsonGrammar(e.target.value)}
              className="mb-6 rounded-xl bg-slate-50 font-mono dark:bg-slate-900"
            />
            {error && (
              <Alert severity="error" className="mb-6 rounded-xl">
                {error}
              </Alert>
            )}
            <Box className="flex justify-between">
              <Button onClick={handleBack} variant="outlined" className="rounded-xl">
                Quay lại
              </Button>
              <Button
                onClick={handleNext}
                disabled={!jsonGrammar.trim()}
                variant="contained"
                className="rounded-xl bg-indigo-600 font-bold"
              >
                Đã có đủ 2 JSON
              </Button>
            </Box>
          </Box>
        )}

        {activeStep === 3 && (
          <Box className="text-center">
            <Typography variant="h5" fontWeight={800} className="mb-4 dark:text-white">
              Sẵn sàng tạo đề thi! 🎉
            </Typography>
            <Typography className="mb-8 text-slate-500">
              Bạn đã cung cấp đủ JSON cho Từ vựng và Ngữ pháp. Hệ thống sẽ tự động ghép nối và lưu
              vào cơ sở dữ liệu.
            </Typography>
            {error && (
              <Alert severity="error" className="mb-6 rounded-xl text-left">
                {error}
              </Alert>
            )}
            <Box className="flex justify-center gap-4">
              <Button
                onClick={handleBack}
                variant="outlined"
                disabled={isSubmitting}
                className="rounded-xl"
              >
                Quay lại sửa JSON
              </Button>
              <Button
                onClick={handleSubmit}
                variant="contained"
                color="success"
                disabled={isSubmitting}
                className="rounded-xl px-8 font-bold shadow-lg"
              >
                {isSubmitting ? (
                  <CircularProgress size={24} color="inherit" className="mr-2" />
                ) : null}
                {isSubmitting ? "Đang xử lý..." : "Hợp nhất & Tạo Đề"}
              </Button>
            </Box>
          </Box>
        )}
      </Paper>
    </Container>
  );
}

function AiExamPanel({
  job,
  polling,
  starting,
  error,
  onGenerate,
  onReset,
}: {
  job: Awaited<ReturnType<typeof getExamGeneration>> | undefined;
  polling: boolean;
  starting: boolean;
  error: string | null;
  onGenerate: () => void;
  onReset: () => void;
}) {
  if (!polling) {
    return (
      <Box className="flex w-full max-w-md flex-col items-center gap-3 text-center">
        {error ? <Alert severity="error" className="w-full rounded-xl text-left">{error}</Alert> : null}
        <Button
          variant="contained"
          size="large"
          onClick={onGenerate}
          disabled={starting}
          className="rounded-xl px-8 font-bold"
          sx={{ backgroundColor: "var(--brand)", "&:hover": { backgroundColor: "var(--brand-deep)" } }}
        >
          {starting ? "Đang bắt đầu…" : "Tạo đề bằng AI"}
        </Button>
        <Typography variant="body2" className="text-slate-500">
          Groq soạn phần Từ vựng và Ngữ pháp・Đọc hiểu, từng 問題 một. Mất khoảng 2–4 phút.
        </Typography>
      </Box>
    );
  }
  if (!job || job.state === "RUNNING") {
    const value = job && job.total ? (job.done / job.total) * 100 : 0;
    return (
      <Box className="w-full max-w-md text-center">
        <LinearProgress variant={job ? "determinate" : "indeterminate"} value={value} className="mb-3 rounded-full" />
        <Typography variant="body2" className="text-slate-600">
          {job ? `${job.step} · ${job.done}/${job.total}` : "Đang bắt đầu…"}
        </Typography>
        <Typography variant="caption" className="text-slate-400">
          Có thể rời trang này: đề vẫn được tạo tiếp trên máy chủ.
        </Typography>
      </Box>
    );
  }
  if (job.state === "FAILED") {
    return (
      <Box className="flex w-full max-w-md flex-col items-center gap-3">
        <Alert severity="error" className="w-full rounded-xl">{job.error ?? "Không tạo được đề."}</Alert>
        <Button variant="outlined" onClick={onReset} className="rounded-xl">Thử lại</Button>
      </Box>
    );
  }
  return (
    <Box className="flex w-full max-w-md flex-col items-center gap-3 text-center">
      <Alert severity="success" className="w-full rounded-xl text-left">
        Đã tạo đề {job.level} gồm {job.questions} câu. Đề đang chờ giảng viên duyệt trước khi học viên thấy.
      </Alert>
      <Box className="flex gap-3">
        {job.examId ? (
          <WebLink
            href={`/account/review/${job.examId}`}
            className="rounded-xl bg-[var(--brand)] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[var(--brand-deep)]"
          >
            Xem và duyệt đề
          </WebLink>
        ) : null}
        <Button variant="outlined" onClick={onReset} className="rounded-xl">Tạo đề khác</Button>
      </Box>
    </Box>
  );
}
