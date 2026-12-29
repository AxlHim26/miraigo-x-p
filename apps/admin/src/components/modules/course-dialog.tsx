"use client";

import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import CrudDialog, { textField } from "@/components/common/crud-dialog";
import { sectionLabels, sectionTypes, mediaUrl } from "@/lib/content";
import * as lms from "@/lib/lms-api";
import { queryKeys } from "@/lib/query-keys";
import type { Course, CourseChapter, CourseSection, CourseSectionType, CourseLesson } from "@/lib/types";

export type CourseAction = (
  | { kind: "course"; item?: Course }
  | { kind: "chapter"; item?: CourseChapter; course: Course }
  | { kind: "section"; item?: CourseSection; chapter: CourseChapter }
  | { kind: "lesson"; item?: CourseLesson; section: CourseSection }
) & { deleting?: boolean };

const labels = { course: "khóa học", chapter: "chương", section: "chủ đề", lesson: "bài học" };
const remove = { course: lms.deleteCourse, chapter: lms.deleteChapter, section: lms.deleteSection, lesson: lms.deleteLesson };

function urlField(data: FormData, key: string) {
  const value = textField(data, key);
  if (key === "videoUrl" && /^[a-zA-Z0-9_-]{11}$/.test(value)) return "https://www.youtube.com/watch?v=" + value;
  if (value && !mediaUrl(value)) throw new Error("Hãy nhập đường dẫn HTTP hoặc HTTPS đầy đủ, không chứa thông tin đăng nhập.");
  return value;
}

async function save(action: CourseAction, data: FormData) {
  if (action.deleting && action.item) return remove[action.kind](action.item.id);
  const title = textField(data, "title");
  const description = textField(data, "description");
  const order = Number(data.get("order"));
  if (action.kind !== "section" && !title) throw new Error("Vui lòng nhập tên.");
  switch (action.kind) {
    case "course": {
      // Every course uses the shared Mount Fuji cover on web and app, so no cover image is asked for.
      const fields = { name: title, description };
      return action.item ? lms.updateCourse(action.item.id, fields) : lms.createCourse(fields);
    }
    case "chapter": {
      const fields = { title, description, chapterOrder: order };
      return action.item ? lms.updateChapter(action.item.id, fields) : lms.createChapter(action.course.id, fields);
    }
    case "section": {
      const fields = { type: textField(data, "type") as CourseSectionType };
      return action.item ? lms.updateSection(action.item.id, fields) : lms.createSection(action.chapter.id, fields);
    }
    case "lesson": {
      const fields = { title, lessonOrder: order, videoUrl: urlField(data, "videoUrl"), pdfUrl: urlField(data, "pdfUrl") };
      return action.item ? lms.updateLesson(action.item.id, fields) : lms.createLesson(action.section.id, fields);
    }
  }
}

function Order({ value, others }: { value?: number; others: number[] }) {
  return <TextField label="Thứ tự hiển thị" name="order" type="number" required
    defaultValue={value ?? Math.max(0, ...others) + 1} slotProps={{ htmlInput: { min: 0, max: 2147483647 } }} />;
}

function Fields({ action }: { action: CourseAction }) {
  if (action.kind === "section") {
    const available = sectionTypes.filter(type => action.item?.type === type || !action.chapter.sections.some(s => s.type === type));
    return <TextField label="Chủ đề" name="type" select defaultValue={action.item?.type ?? available[0]} required
      helperText={action.item && "Các bài học hiện tại sẽ chuyển sang chủ đề đã chọn."}>
      {available.map(type => <MenuItem key={type} value={type}>{sectionLabels[type]}</MenuItem>)}
    </TextField>;
  }
  const maxUrl = { htmlInput: { maxLength: 500 } };
  return <>
    <TextField label={"Tên " + labels[action.kind]} name="title" required slotProps={{ htmlInput: { maxLength: 200 } }}
      defaultValue={action.kind === "course" ? action.item?.name : action.item?.title}
      helperText={action.kind === "course" && "Thêm N5, N4, N3, N2 hoặc N1 vào tên để web nhận diện cấp độ."}/>
    {action.kind !== "lesson" && <TextField label="Mô tả" name="description" multiline minRows={3} defaultValue={action.item?.description ?? ""}/>}
    {action.kind === "chapter" && <>
      <Order value={action.item?.chapterOrder} others={action.course.chapters.map(row => row.chapterOrder)}/>
      {!action.item && <p className="secondary">Chương mới có sẵn 5 chủ đề. Web hiển thị từng chủ đề khi có bài học.</p>}
    </>}
    {action.kind === "lesson" && <>
      <Order value={action.item?.lessonOrder} others={action.section.lessons.map(row => row.lessonOrder)}/>
      <TextField label="Video" name="videoUrl" defaultValue={action.item?.videoUrl ?? ""} slotProps={maxUrl}
        helperText="Nhập đường dẫn video hoặc mã YouTube 11 ký tự. Mã sẽ được chuyển thành liên kết."/>
      <TextField label="Đường dẫn PDF" name="pdfUrl" slotProps={maxUrl} defaultValue={action.item?.pdfUrl ?? ""}/>
    </>}
  </>;
}

export default function CourseDialog({ action, close }: { action: CourseAction; close: () => void }) {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (data: FormData) => save(action, data),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.courses });
      close();
    }
  });
  const name = action.kind === "course" ? action.item?.name : action.kind === "section" ?
    action.item && sectionLabels[action.item.type] : action.item?.title;
  return <CrudDialog title={(action.deleting ? "Xóa " : action.item ? "Sửa " : "Thêm ") + labels[action.kind]}
    onClose={close} onSubmit={mutation.mutate} loading={mutation.isPending} error={mutation.error} deleting={action.deleting}>
    {action.deleting ? <p>Xóa vĩnh viễn <strong>{name}</strong>{action.kind !== "lesson" && " cùng toàn bộ nội dung bên trong"}?</p> :
      <Fields action={action}/>}
  </CrudDialog>;
}
