"use client";

import Alert from "@mui/material/Alert";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Heading, QueryState, Empty, Switcher, Filter } from "@/components/common/workspace";
import CrudDialog, { textField } from "@/components/common/crud-dialog";
import { sectionLabels, levels } from "@/lib/content";
import { apiRequest } from "@/lib/api-client";

type Resource = { id: string; source: "COURSE" | "PACKAGED"; resource_key: string; skill: string; title: string; level: string | null; course_lesson_id: number | null; content: Record<string, unknown> };
type Summary = { resources: number; profiles: number; attempts: number; conversations: number; activity: { skill: string; sessions: number; seconds: number }[] };
type Exam = { id: number; title: string; level: string; code: string; review_status: string; content_status: string; question_count: number; reviewed_by?: string; review_comment?: string };
const base = "/api/v1/admin/learning";
const skills = { COURSE: "Khóa học", ...sectionLabels, SPEAKING: "Luyện nói" };

export default function LearningAdmin() {
  const [tab, select] = useState(0);
  return <>
    <Heading title="Dữ liệu học tập">Học liệu dùng chung, tình trạng đề và thống kê từ dữ liệu máy chủ.</Heading>
    <Switcher labels={["Thống kê", "Học liệu", "Tình trạng đề JLPT"]} current={tab} select={select}/>
    {tab === 0 ? <Stats/> : tab === 1 ? <Resources/> : <ExamStatuses/>}
  </>;
}

function Stats() {
  const query = useQuery({ queryKey: [base, "summary"], queryFn: () => apiRequest<Summary>(base + "/summary") });
  return <><QueryState query={query}/>{query.data && <>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 sm:gap-4">
      {([['resources', 'Học liệu chung'], ['profiles', 'Hồ sơ học viên'], ['attempts', 'Lần tự luyện'], ['conversations', 'Hội thoại AI']] as const)
        .map(([key, label]) => <div key={key} className="admin-panel p-5"><strong className="text-3xl">{query.data[key]}</strong><p className="secondary">{label}</p></div>)}
    </div>
    <div className="admin-panel divide-y"><h2 className="heading p-5">Hoạt động 30 ngày gần nhất</h2>
      {query.data.activity.map(row => <div className="row" key={row.skill}>
        <strong className="flex-1">{skills[row.skill as keyof typeof skills] ?? row.skill}</strong>
        <span className="secondary">{row.sessions} phiên · {Math.round(row.seconds / 60)} phút</span>
      </div>)}
      {!query.data.activity.length && <Empty>Chưa có phiên học gửi lên máy chủ.</Empty>}
    </div>
  </>}</>;
}

function Resources() {
  const [page, setPage] = useState(0);
  const [skill, setSkill] = useState("all");
  const [editing, edit] = useState<Resource | null | undefined>();
  const query = useQuery({ queryKey: [base, "resources", page, skill], queryFn: () => apiRequest<Resource[]>(base + "/resources?limit=50&offset=" + page * 50 + (skill === "all" ? "" : "&skill=" + skill)) });
  return <>
    <Alert severity="info">Danh mục ngữ pháp hiện có trên X-P còn được đóng gói trong ứng dụng. Học liệu tạo ở đây phục vụ API mới, chưa tự thay thế nội dung đóng gói.</Alert>
    <div className="flex flex-wrap gap-3">
      <Filter label="Kỹ năng" value={skill} options={{ all: "Tất cả", ...skills }} onChange={value => { setSkill(value); setPage(0); }}/>
      <button className="action" onClick={() => edit(null)}>Thêm học liệu</button>
    </div>
    <QueryState query={query}/>
    <div className="admin-panel divide-y">
      {query.data?.map(resource => <button className="row w-full" key={resource.id} onClick={() => edit(resource)}>
        <div className="flex-1"><strong>{resource.title}</strong><p className="secondary">{resource.resource_key} · {resource.source}</p></div>
        <span className="secondary">{resource.level} · {skills[resource.skill as keyof typeof skills]}</span>
      </button>)}
      {query.data?.length === 0 && <Empty>Chưa có học liệu dùng chung trong bộ lọc này.</Empty>}
    </div>
    <div className="flex items-center gap-3">
      <button className="subtle" disabled={!page || query.isFetching} onClick={() => setPage(page - 1)}>Trước</button>
      <span className="secondary">Trang {page + 1}</span>
      <button className="subtle" disabled={query.data?.length !== 50 || query.isFetching} onClick={() => setPage(page + 1)}>Sau</button>
    </div>
    {editing !== undefined && <ResourceEditor item={editing} close={() => edit(undefined)}/>}
  </>;
}

function ResourceEditor({ item, close }: { item: Resource | null; close: () => void }) {
  const client = useQueryClient();
  const [source, setSource] = useState(item?.source ?? "PACKAGED");
  const mutation = useMutation({
    mutationFn: (data: FormData) => {
      const content: unknown = JSON.parse(textField(data, "content"));
      if (!content || Array.isArray(content) || typeof content !== "object") throw new Error("Nội dung cần là đối tượng JSON.");
      return apiRequest(base + "/resources", { method: "POST", body: JSON.stringify({
        source, key: item?.resource_key ?? textField(data, "key"), skill: item?.skill ?? textField(data, "skill"),
        title: textField(data, "title"), level: textField(data, "level") || null,
        courseLessonId: source === "COURSE" ? item?.course_lesson_id ?? Number(data.get("lesson")) : null, content
      }) });
    },
    onSuccess: async () => { await client.invalidateQueries({ queryKey: [base] }); close(); }
  });
  return <CrudDialog title={item ? "Sửa học liệu" : "Thêm học liệu"} loading={mutation.isPending} error={mutation.error} onClose={close} onSubmit={mutation.mutate}>
    <TextField label="Nguồn" select value={source} disabled={!!item} onChange={e => setSource(e.target.value as Resource['source'])}>
      <MenuItem value="PACKAGED">Nội dung đóng gói</MenuItem><MenuItem value="COURSE">Bài trong khóa học</MenuItem>
    </TextField>
    <TextField name="key" label="Mã học liệu ổn định" required disabled={!!item} defaultValue={item?.resource_key} slotProps={{ htmlInput: { maxLength: 200 } }}/>
    {source === "COURSE" && <TextField name="lesson" label="ID bài học trong khóa học" type="number" required disabled={!!item} defaultValue={item?.course_lesson_id} slotProps={{ htmlInput: { min: 1 } }}/>}
    <TextField name="title" label="Tên học liệu" required defaultValue={item?.title} slotProps={{ htmlInput: { maxLength: 255 } }}/>
    <TextField name="skill" label="Kỹ năng" select disabled={!!item} defaultValue={item?.skill ?? "READING"}>
      {Object.entries(skills).map(([key, title]) => <MenuItem key={key} value={key}>{title}</MenuItem>)}
    </TextField>
    <TextField name="level" label="Cấp độ" select defaultValue={item?.level ?? "N5"}>
      {Object.keys(levels).map(level => <MenuItem key={level} value={level}>{level}</MenuItem>)}
    </TextField>
    <TextField name="content" label="Nội dung JSON" required multiline minRows={5} defaultValue={JSON.stringify(item?.content ?? {}, null, 2)}/>
    <p className="secondary">Học liệu đã có lịch sử làm bài cần tạo mã phiên bản mới nếu thay đổi nội dung câu hỏi.</p>
  </CrudDialog>;
}

function ExamStatuses() {
  const query = useQuery({ queryKey: [base, "exams"], queryFn: () => apiRequest<Exam[]>(base + "/exams") });
  const names: Record<string, string> = { PENDING: "Chờ giảng viên duyệt", APPROVED: "Đã duyệt", REJECTED: "Bị từ chối" };
  return <><QueryState query={query}/><div className="admin-panel divide-y">
    {query.data?.map(exam => <div className="row flex-wrap" key={exam.id}>
      <div className="flex-1"><strong>{exam.title}</strong><p className="secondary">{exam.code} · {exam.level} · {exam.question_count} câu</p>
        {exam.review_comment && <p className="secondary">{exam.review_comment}</p>}</div>
      <span className="text-sm font-semibold text-blue-700">{names[exam.review_status] ?? exam.review_status}</span>
      {exam.content_status !== "COMPLETE" && <span className="secondary">Chưa đủ nội dung</span>}
    </div>)}
    {!query.data?.length && query.isSuccess && <Empty>Chưa có đề.</Empty>}
  </div></>;
}
