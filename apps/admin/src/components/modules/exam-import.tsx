"use client";

import Alert from "@mui/material/Alert";
import TextField from "@mui/material/TextField";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Filter } from "@/components/common/workspace";
import { levels } from "@/lib/content";
import { parseExam, sectionNames } from "@/lib/exam-import";
import { importExam } from "@/lib/resources";

export default function ExamImport() {
  const [level, setLevel] = useState("N5");
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ReturnType<typeof parseExam>>();
  const mutation = useMutation({ mutationFn: importExam });
  const result = mutation.data;
  if (result) return <div className="space-y-4">
    <Alert severity={result.importedQuestions && !result.skippedQuestions ? "success" : "warning"}>
      Đề {result.examCode} đã được chuyển cho giảng viên duyệt. Đã nhập {result.importedSections} phần,
      {" "}{result.importedQuestions} câu, bỏ qua {result.skippedQuestions} câu.
      {result.warnings?.map((warning, index) => <p key={index}>{warning}</p>)}
    </Alert>
    <button className="subtle" onClick={() => {
      setPreview(undefined); setSource(""); setTitle(""); mutation.reset();
    }}>Nhập đề khác</button>
  </div>;
  return <form className="admin-panel space-y-5 p-5" onSubmit={event => {
    event.preventDefault();
    if (mutation.isPending) return;
    if (preview) {
      mutation.mutate({ title: title.trim(), level, sections: preview });
      return;
    }
    try {
      if (!title.trim()) throw new Error("Hãy nhập tên đề.");
      setPreview(parseExam(source));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }}>
    <h2 className="heading">Tạo đề mới từ JSON</h2>
    <p className="secondary">Nhập một đề mới, giữ nguyên các đề hiện có. Giảng viên cần duyệt trên X-P trước khi học viên thấy đề.</p>
    {preview ? <>
      <h3 className="font-semibold">{level} · {title}</h3>
      {preview.map((section, index) => <details key={index} className="rounded-xl bg-[#fbf7f6] p-4">
        <summary className="cursor-pointer font-semibold">{sectionNames[section.type]} · {section.problems.flatMap(p => p.questions).length} câu</summary>
        {section.problems.flatMap(p => p.questions).map((q, i) => <div key={i} className="mt-3 border-t pt-3">
          {q.passage && <p className="mb-2 whitespace-pre-wrap">{q.passage}</p>}
          <p>{q.number}. {q.prompt}</p>
          {q.options.map(opt => <p key={opt.key} className={opt.key === q.correctAnswer ? "font-bold text-emerald-700" : "secondary"}>
            {opt.key}. {opt.text} {opt.key === q.correctAnswer && "✓"}
          </p>)}
          {q.audioUrl && <p className="secondary">{q.audioUrl}</p>}
          {q.explanation && <p>{q.explanation}</p>}
        </div>)}
      </details>)}
    </> : <>
      <div className="flex flex-wrap gap-3">
        <TextField label="Tên đề" value={title} required onChange={event => setTitle(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 255 } }} sx={{ flex: "1 1 230px" }}/>
        <Filter options={levels} label="Cấp độ" value={level} onChange={setLevel}/>
      </div>
      <input type="file" accept=".json,application/json" className="max-w-full text-sm" aria-label="Tệp đề JLPT"
        onChange={async event => {
          const file = event.target.files?.[0];
          if (!file) return;
          try {
            setSource(await file.text());
            setError("");
          } catch { setError("Không đọc được tệp đề."); }
        }}/>
      <TextField fullWidth multiline minRows={7} maxRows={14} required label="Nội dung JSON" value={source}
        helperText="Dùng đối tượng chứa sections hoặc mảng các phần thi theo định dạng X-P. Kiểm tra lại cấp độ trước khi gửi."
        onChange={e => setSource(e.target.value)}/>
    </>}
    {(error || mutation.error) && <Alert severity="error">{error || mutation.error?.message}</Alert>}
    <div className="flex flex-wrap gap-3">
      {preview && <button type="button" disabled={mutation.isPending} className="subtle" onClick={() => { setPreview(undefined); mutation.reset(); }}>Chỉnh sửa</button>}
      <button className="action" type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Đang gửi…" : preview ? "Gửi giảng viên duyệt" : "Kiểm tra và xem trước"}
      </button>
    </div>
  </form>;
}
