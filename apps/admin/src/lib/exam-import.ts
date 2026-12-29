import { z } from "zod";

const text = z.string().trim().min(1, "Không được để trống.");
const question = z.object({
  number: z.coerce.string().regex(/^[1-9]\d{0,8}$/, "Số câu không hợp lệ."),
  prompt: text,
  explanation: z.string().nullish(),
  passage: z.string().nullish(),
  audioUrl: z.string().trim().nullish(),
  options: z.array(z.object({ key: text, text })).min(2, "Cần ít nhất 2 lựa chọn."),
  correctAnswer: text
}).superRefine((item, ctx) => {
  const keys = new Set(item.options.map(option => option.key));
  if (keys.size !== item.options.length) ctx.addIssue({ code: "custom", message: "Trùng mã lựa chọn." });
  if (!keys.has(item.correctAnswer)) ctx.addIssue({ code: "custom", message: "Đáp án không khớp với lựa chọn." });
});

const schema = z.object({
  sections: z.array(z.object({
    type: z.enum(["VOCABULARY", "GRAMMAR_READING", "READING", "LISTENING"]),
    durationMinutes: z.number().int().positive().optional(),
    problems: z.array(z.object({
      problemNumber: z.coerce.string().optional(),
      questions: z.array(question).nonempty()
    })).nonempty()
  })).nonempty()
});

export const sectionNames = {
  VOCABULARY: "Từ vựng", GRAMMAR_READING: "Ngữ pháp và đọc", READING: "Đọc hiểu", LISTENING: "Nghe hiểu"
};

export function parseExam(input: string) {
  let value: unknown;
  try {
    value = JSON.parse(input);
  } catch {
    throw new Error("JSON không hợp lệ. Hãy kiểm tra dấu ngoặc, dấu phẩy và dấu nháy.");
  }
  // Only retain the parsed content. A source file may carry replaceExisting=true.
  const result = schema.safeParse(Array.isArray(value) ? { sections: value } : value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error("Kiểm tra " + issue.path.join(".") + " — " + issue.message);
  }
  for (const section of result.data.sections) {
    const questions = section.problems.flatMap(p => p.questions);
    if (section.type === "LISTENING" && questions.some(q => !q.audioUrl || !/^(https?:\/\/|\/audio\/)\S+/i.test(q.audioUrl))) {
      throw new Error("Mỗi câu nghe cần một đường dẫn âm thanh HTTP, HTTPS hoặc /audio/.");
    }
  }
  return result.data.sections;
}
