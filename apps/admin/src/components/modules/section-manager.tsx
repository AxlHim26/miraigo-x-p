"use client";

import Chevron from "@mui/icons-material/ChevronRightRounded";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Empty, Filter, QueryState, Search } from "@/components/common/workspace";
import { catalog, matches, sectionLabels } from "@/lib/content";
import { coursesQuery } from "@/lib/resources";
import type { CourseSectionType } from "@/lib/types";
import CourseDialog, { type CourseAction } from "./course-dialog";

export default function SectionManager({ type }: { type: CourseSectionType }) {
  const query = useQuery(coursesQuery);
  const [search, setSearch] = useState("");
  const [courseId, setCourseId] = useState("all");
  const [dialog, setDialog] = useState<CourseAction>();
  const courses = query.data ?? [];
  const { sections, chapters } = catalog(courses.filter(c => courseId === "all" || String(c.id) === courseId));
  const rows = sections.filter(row => row.section.type === type && matches(search, row.course.name, row.chapter.title,
    ...row.section.lessons.map(lesson => lesson.title)));
  const missing = chapters.filter(row => !row.chapter.sections.some(section => section.type === type) &&
    matches(search, row.course.name, row.chapter.title));
  return <>
    <div className="flex flex-wrap items-center gap-3">
      <Search label="Tìm khóa học, chương, bài học" value={search} onChange={setSearch}/>
      <Filter label="Khóa học" options={{ all: "Tất cả", ...Object.fromEntries(courses.map(c => [c.id, c.name])) }}
        value={courseId} onChange={setCourseId}/>
      <Link className="subtle" href="/courses">Quản lý khóa học</Link>
    </div>
    <QueryState query={query}/>
    {query.isSuccess && <div className="admin-panel divide-y">
      {rows.map(({ href, course, chapter, section }) => <div key={section.id} className="flex flex-wrap items-center pr-3">
        <Link href={href} className="row flex-[1_1_260px]">
          <div className="min-w-0 flex-1">
            <p className="secondary">{course.name}</p>
            <h2 className="font-semibold">{chapter.title}</h2>
            <p className="secondary line-clamp-2">{section.lessons.length} bài học {section.lessons.length > 0 && " · " + section.lessons.map(l => l.title).join(" · ")}</p>
          </div>
          <Chevron className="text-slate-400"/>
        </Link>
        <button className="subtle m-2" onClick={() => setDialog({ kind: "lesson", section })}>Thêm bài học</button>
      </div>)}
      {missing.map(({ chapter, course }) => <div key={"missing-" + chapter.id} className="row flex-wrap justify-between">
        <p>{course.name} · {chapter.title}</p>
        <Link className="subtle" href={"/courses/" + course.id + "/chapters/" + chapter.id}>Bổ sung chủ đề</Link>
      </div>)}
      {!rows.length && !missing.length && <Empty>
        {!chapters.length ? "Hãy tạo khóa học và chương để thêm bài " + sectionLabels[type] + "." : "Không tìm thấy kết quả."}
      </Empty>}
    </div>}
    {dialog && <CourseDialog action={dialog} close={() => setDialog(undefined)}/>}
  </>;
}
