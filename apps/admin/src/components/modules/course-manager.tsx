"use client";

import Add from "@mui/icons-material/AddRounded";
import Delete from "@mui/icons-material/DeleteOutlineRounded";
import Edit from "@mui/icons-material/EditOutlined";
import Chevron from "@mui/icons-material/ChevronRightRounded";
import IconButton from "@mui/material/IconButton";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Heading, QueryState, Empty, Search } from "@/components/common/workspace";
import { chapterPath, catalog, matches, sectionPath, sectionTypes, sectionLabels, mediaUrl } from "@/lib/content";
import { coursesQuery } from "@/lib/resources";
import CourseDialog, { type CourseAction } from "./course-dialog";

type Props = { routeCourseId: number | null; routeChapterId: number | null; routeSectionId: number | null };
type Row = { title: string; href?: string; summary: ReactNode; action: CourseAction; canEdit?: boolean };

function Media({ video, pdf }: { video?: string | null; pdf?: string | null }) {
  const videoLink = mediaUrl(video);
  const pdfLink = mediaUrl(pdf);
  return <div className="mt-1 flex flex-wrap gap-4 text-sm font-semibold text-blue-700">
    {videoLink && <a href={videoLink} target="_blank" rel="noopener noreferrer">Mở video ↗</a>}
    {pdfLink && <a href={pdfLink} target="_blank" rel="noopener noreferrer">Mở PDF ↗</a>}
    {(!videoLink && video || !pdfLink && pdf) ? <span className="text-amber-700">Có đường dẫn không hợp lệ</span> :
      !videoLink && !pdfLink && <span className="text-amber-700">Chưa có học liệu</span>}
  </div>;
}

export default function CourseManager({ routeCourseId, routeChapterId, routeSectionId }: Props) {
  const query = useQuery(coursesQuery);
  const [dialog, setDialog] = useState<CourseAction>();
  const [search, setSearch] = useState("");
  const courses = query.data ?? [];
  const course = courses.find(row => row.id === routeCourseId);
  const chapter = course?.chapters.find(row => row.id === routeChapterId);
  const section = chapter?.sections.find(row => row.id === routeSectionId);
  if (!query.isSuccess) return <QueryState query={query}/>;
  if ((routeCourseId && !course) || (routeChapterId && !chapter) || (routeSectionId && !section)) {
    return <Heading title="Không tìm thấy nội dung"><Link className="text-blue-700" href="/courses">Về danh sách khóa học</Link></Heading>;
  }

  let title = "Khóa học";
  let addLabel = "Thêm khóa học";
  let create: CourseAction | undefined = { kind: "course" };
  let rows: Row[];
  if (section) {
    title = sectionLabels[section.type];
    addLabel = "Thêm bài học";
    create = { kind: "lesson", section };
    rows = section.lessons.map(item => ({
      title: item.lessonOrder + ". " + item.title, action: { kind: "lesson", item, section },
      summary: <Media video={item.videoUrl} pdf={item.pdfUrl}/>
    }));
  } else if (course && chapter) {
    title = chapter.title;
    addLabel = "Thêm chủ đề";
    const available = sectionTypes.some(type => !chapter.sections.some(s => s.type === type));
    create = available ? { kind: "section", chapter } : undefined;
    rows = [...chapter.sections].sort((a, b) => sectionTypes.indexOf(a.type) - sectionTypes.indexOf(b.type)).map(item => ({
      title: sectionLabels[item.type], href: sectionPath(course.id, chapter.id, item.id),
      summary: item.lessons.length ? item.lessons.length + " bài học" : "Chưa có bài học · Ẩn trên web",
      action: { kind: "section", chapter, item }, canEdit: available
    }));
  } else if (course) {
    title = course.name;
    addLabel = "Thêm chương";
    create = { kind: "chapter", course };
    rows = course.chapters.map(item => ({
      title: item.chapterOrder + ". " + item.title, href: chapterPath(course.id, item.id),
      summary: item.sections.length + " chủ đề · " + item.sections.reduce((sum, s) => sum + s.lessons.length, 0) + " bài học",
      action: { kind: "chapter", course, item }
    }));
  } else {
    rows = courses.map(item => ({
      title: item.name, href: "/courses/" + item.id,
      summary: item.chapters.length + " chương · " + catalog([item]).lessons.length + " bài học",
      action: { kind: "course", item }
    }));
  }
  const visible = rows.filter(row => matches(search, row.title));
  return <>
    {course && <nav className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-blue-700" aria-label="Đường dẫn">
      <Link className="shrink-0" href="/courses">Khóa học</Link>
      {chapter && <><Chevron fontSize="small" className="shrink-0"/><Link className="min-w-0 truncate" href={"/courses/" + course.id}>{course.name}</Link></>}
      {chapter && section && <><Chevron fontSize="small" className="shrink-0"/><Link className="min-w-0 truncate" href={chapterPath(course.id, chapter.id)}>{chapter.title}</Link></>}
    </nav>}
    <Heading title={title} action={create && <button className="action" onClick={() => setDialog(create)}>
      <Add fontSize="small"/>{addLabel}</button>}>
      {section ? section.lessons.length + " bài học" : chapter ? chapter.description || "Chọn chủ đề để quản lý bài học." :
        course ? course.description || "Chọn chương để xem các chủ đề." : "Quản lý chương, bài học, video và tài liệu PDF."}
    </Heading>
    {!!rows.length && <div className="flex"><Search label="Tìm theo tên" value={search} onChange={setSearch}/></div>}
    <div className="admin-panel divide-y">
      {visible.map(({ title, href, summary, action, canEdit }) => {
        const content = <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{title}</h2>
          <div className="secondary mt-1">{summary}</div>
        </div>;
        return <div key={action.item?.id} id={section ? "lesson-" + action.item?.id : undefined}
          className="flex scroll-mt-24 items-center gap-1 pr-2 target:bg-blue-50 sm:gap-2 sm:pr-3">
          {href ? <Link href={href} className="row flex-1">{content}<Chevron className="text-slate-400"/></Link> :
            <div className="row flex-1">{content}</div>}
          <div className="flex shrink-0">
            {canEdit !== false && <IconButton aria-label={"Sửa " + title} onClick={() => setDialog(action)}><Edit fontSize="small"/></IconButton>}
            <IconButton aria-label={"Xóa " + title} color="error" onClick={() => setDialog({ ...action, deleting: true })}>
              <Delete fontSize="small"/>
            </IconButton>
          </div>
        </div>;
      })}
      {!visible.length && <Empty>{rows.length ? "Không tìm thấy kết quả." : "Chưa có nội dung. Chọn “" + addLabel + "” để bắt đầu."}</Empty>}
    </div>
    {dialog && <CourseDialog action={dialog} close={() => setDialog(undefined)} />}
  </>;
}
