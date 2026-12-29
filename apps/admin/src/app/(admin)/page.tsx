"use client";

import Chevron from "@mui/icons-material/ChevronRightRounded";
import People from "@mui/icons-material/PeopleAltOutlined";
import School from "@mui/icons-material/SchoolOutlined";
import Book from "@mui/icons-material/AutoStoriesOutlined";
import Exam from "@mui/icons-material/AssignmentOutlined";
import Refresh from "@mui/icons-material/RefreshRounded";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

import { Heading, Empty, QueryState } from "@/components/common/workspace";
import { coursesQuery, usersQuery, examsQuery, communityQuery } from "@/lib/resources";
import { catalog, mediaUrl, sectionLabels, sectionTypes } from "@/lib/content";

export default function Dashboard() {
  const client = useQueryClient();
  const courses = useQuery(coursesQuery);
  const users = useQuery(usersQuery);
  const exams = useQuery(examsQuery);
  const community = useQuery(communityQuery);
  const { lessons, chapters } = catalog(courses.data ?? []);
  const missing = lessons.filter(({ lesson }) => !mediaUrl(lesson.videoUrl) && !mediaUrl(lesson.pdfUrl));
  const cards = [
    { label: "Khóa học", href: "/courses", icon: School, query: courses },
    { label: "Bộ từ cộng đồng", href: "/vocabulary", icon: Book, query: community },
    { label: "Đề đã công bố", href: "/jlpt", icon: Exam, query: exams },
    { label: "Tài khoản", href: "/users", icon: People, query: users }
  ];
  return <>
    <Heading title="Tổng quan" action={<button className="subtle" disabled={cards.some(card => card.query.isFetching)}
      onClick={() => client.invalidateQueries()}><Refresh fontSize="small"/>Làm mới</button>}>
      Nội dung và tài khoản dùng chung trên web và ứng dụng MiraiGo.
    </Heading>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map(({ label, href, icon: Icon, query }) => <Link key={href} href={href}
        className="admin-panel flex flex-col gap-2 p-4 transition hover:border-[var(--brand-border)] sm:p-5">
        <div className="flex items-center justify-between">
          <span className="badge"><Icon /></span><Chevron className="text-slate-400"/>
        </div>
        {query.error ? <span className="text-sm text-red-700">Lỗi tải dữ liệu</span> :
          <strong className="text-3xl tracking-tight">{query.data?.length ?? "…"}</strong>}
        <span className="text-sm text-slate-600">{label}</span>
      </Link>)}
    </div>
    <QueryState query={courses} />
    {courses.isSuccess && <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
      <section className="admin-panel overflow-hidden">
        <div className="fuji p-6">
          <h2 className="heading">Nội dung khóa học</h2>
          <p className="mt-1 text-sm text-slate-700">{chapters.length} chương · {lessons.length} bài học</p>
          <Link href="/courses" className="action mt-5">Quản lý khóa học <Chevron fontSize="small"/></Link>
        </div>
        {sectionTypes.map(type => <Link className="row border-t" key={type} href={"/" + type.toLowerCase()}>
          <span className="flex-1 font-medium">{sectionLabels[type]}</span>
          <span className="secondary">{lessons.filter(item => item.section.type === type).length} bài</span>
          <Chevron className="text-slate-400" />
        </Link>)}
      </section>
      <section className="admin-panel overflow-hidden">
        <div className="border-b p-5">
          <h2 className="heading">Cần bổ sung học liệu</h2>
          <p className="secondary">{missing.length} bài chưa có đường dẫn video hoặc PDF hợp lệ.</p>
        </div>
        {!courses.data.length ? <Empty>Chưa có khóa học trên máy chủ. Khi danh sách trống, X-P có thể hiển thị khóa học mẫu.</Empty>
          : !missing.length ? <Empty>{lessons.length ? "Các bài đều có đường dẫn học liệu." : "Chưa có bài học để kiểm tra."}</Empty>
          : <div className="max-h-96 divide-y overflow-y-auto">{missing.map(({ lesson, course, chapter, href }) =>
            <Link key={lesson.id} className="row" href={href + "#lesson-" + lesson.id}>
              <div className="min-w-0 flex-1"><p className="font-semibold">{lesson.title}</p>
                <p className="secondary">{course.name} · {chapter.title}</p></div>
              <Chevron className="text-slate-400"/>
            </Link>)}</div>}
      </section>
    </div>}
  </>;
}
