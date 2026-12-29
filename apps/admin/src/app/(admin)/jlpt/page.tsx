"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Chevron from "@mui/icons-material/ChevronRightRounded";
import { Empty, Heading, QueryState, Filter, Search, Switcher } from "@/components/common/workspace";
import ExamImport from "@/components/modules/exam-import";
import { levels, matches, mediaUrl } from "@/lib/content";
import { examsQuery, examQuery } from "@/lib/resources";

function Detail({ id, back }: { id: number; back: () => void }) {
  const query = useQuery(examQuery(id));
  const exam = query.data;
  return <>
    <button type="button" className="subtle" onClick={back}>← Danh sách đề</button>
    <QueryState query={query}/>
    {exam && <>
      <h2 className="heading">{exam.title} · {exam.totalDurationMinutes} phút</h2>
      {exam.sections.map(section => <details key={section.id} className="admin-panel divide-y">
        <summary className="cursor-pointer p-5 font-semibold">
          {section.title} · {section.questions.length} câu · {section.durationMinutes} phút
        </summary>
        {section.questions.map(q => {
          const audio = q.audioUrl?.startsWith("/audio/") ? q.audioUrl : mediaUrl(q.audioUrl);
          return <div key={q.id} className="space-y-3 p-5">
            {q.passageText && <p className="whitespace-pre-wrap rounded-xl bg-[#fbf7f6] p-4">{q.passageText}</p>}
            {audio && <audio controls preload="none" src={audio} className="max-w-full" aria-label={"Nghe câu " + q.questionNumber}/>}
            <p className="font-semibold">{q.questionNumber}. {q.prompt}</p>
            <ul className="grid gap-2 sm:grid-cols-2">{q.options.map(opt => <li key={opt.key}>{opt.key}. {opt.text}</li>)}</ul>
          </div>;
        })}
      </details>)}
      {!exam.sections.length && <Empty>Đề chưa có phần thi.</Empty>}
    </>}
  </>;
}

function Published() {
  const query = useQuery(examsQuery);
  const [level, setLevel] = useState("all");
  const [search, setSearch] = useState("");
  const [id, setId] = useState<number>();
  const exams = query.data?.filter(exam => (level === "all" || exam.level === level) && matches(search, exam.code, exam.title));
  if (id) return <Detail id={id} back={() => setId(undefined)}/>;
  return <>
    <div className="flex flex-wrap gap-3">
      <Search label="Tìm theo tên hoặc mã đề" value={search} onChange={setSearch}/>
      <Filter label="Cấp độ" options={{ all: "Tất cả", ...levels }} value={level} onChange={setLevel}/>
      <button type="button" className="subtle" disabled={query.isFetching} onClick={() => query.refetch()}>Làm mới</button>
    </div>
    <QueryState query={query}/>
    <section className="admin-panel divide-y">
      {exams?.map(exam => <button className="row w-full" key={exam.id} onClick={() => setId(exam.id)}>
        <span className="badge">{exam.level}</span>
        <span className="flex-1"><strong>{exam.title}</strong><span className="secondary block">{exam.code}</span></span>
        <span className="secondary">{exam.totalDurationMinutes} phút</span><Chevron className="text-slate-400"/>
      </button>)}
      {exams?.length === 0 && <Empty>Không có đề đã công bố phù hợp.</Empty>}
    </section>
  </>;
}

export default function Exams() {
  const [index, setIndex] = useState(0);
  return <>
    <Heading title="Đề thi JLPT">Danh sách chỉ gồm các đề học viên có thể mở trên web và ứng dụng.</Heading>
    <Switcher labels={["Đã công bố", "Nhập đề mới"]} current={index} select={setIndex}/>
    {index === 0 ? <Published/> : <ExamImport/>}
  </>;
}
