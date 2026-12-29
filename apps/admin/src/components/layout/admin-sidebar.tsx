"use client";

import Grid from "@mui/icons-material/GridViewRounded";
import Courses from "@mui/icons-material/SchoolOutlined";
import Book from "@mui/icons-material/AutoStoriesOutlined";
import Grammar from "@mui/icons-material/EditNoteRounded";
import Headphones from "@mui/icons-material/HeadphonesRounded";
import Reading from "@mui/icons-material/ArticleOutlined";
import Exam from "@mui/icons-material/AssignmentOutlined";
import Users from "@mui/icons-material/PeopleAltOutlined";
import Trophy from "@mui/icons-material/EmojiEventsOutlined";
import Logout from "@mui/icons-material/LogoutRounded";
import Menu from "@mui/icons-material/MenuRounded";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import BrandLogo from "@/components/common/brand-logo";
import { useAdmin } from "@/components/auth/auth-guard";
import { logout } from "@/lib/lms-api";

const groups = [
  { name: "Quản lý", items: [
    { path: "/", label: "Tổng quan", icon: Grid },
    { path: "/users", label: "Tài khoản", icon: Users },
    { path: "/learning", label: "Dữ liệu học tập", icon: Book },
    { path: "/xp", label: "Bảng xếp hạng XP", icon: Trophy },
  ] },
  { name: "Học liệu", items: [
    { path: "/courses", label: "Khóa học", icon: Courses },
    { path: "/vocabulary", label: "Từ vựng", icon: Book },
    { path: "/grammar", label: "Ngữ pháp", icon: Grammar },
    { path: "/reading", label: "Đọc hiểu", icon: Reading },
    { path: "/listening", label: "Nghe hiểu", icon: Headphones },
    { path: "/jlpt", label: "Đề thi JLPT", icon: Exam },
  ] }
];

export default function AdminSidebar() {
  const profile = useAdmin();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  async function signOut() {
    setPending(true);
    try {
      await logout();
      window.location.replace("/login");
    } catch {
      window.location.replace("/login?logout=failed");
    }
  }
  const sidebar = (
    <div className="flex h-dvh w-60 flex-col overflow-auto bg-white p-4">
      <Link href="/" className="px-3 pt-2" onClick={() => setOpen(false)}><BrandLogo subtitle="Trang quản trị" /></Link>
      <nav aria-label="Điều hướng quản trị" className="mb-6">
        {groups.map(group => <div className="mt-7 space-y-1" key={group.name}>
          <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-widest text-slate-500">{group.name}</p>
          {group.items.map(({ path, label, icon: Icon }) => {
            const active = pathname === path || pathname.startsWith(path + "/");
            return <Link key={path} href={path} className="admin-nav-item" aria-current={active ? "page" : undefined}
              data-active={active} onClick={() => setOpen(false)}>
              <Icon fontSize="small" /> {label}
            </Link>;
          })}
        </div>)}
      </nav>
      <div className="mt-auto flex items-center gap-2 border-t px-1 pt-4">
        <div className="badge">{profile.username.charAt(0).toUpperCase()}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{profile.username}</p>
          <p className="text-xs text-slate-500">Quản trị viên</p>
        </div>
        <IconButton title="Đăng xuất" aria-label="Đăng xuất" disabled={pending} onClick={signOut}>
          <Logout fontSize="small"/>
        </IconButton>
      </div>
    </div>
  );
  return <>
    <aside className="sticky top-0 hidden self-start border-r lg:block">{sidebar}</aside>
    <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-4 py-3 lg:hidden">
      <BrandLogo subtitle="Trang quản trị" />
      <IconButton aria-label="Mở menu" onClick={() => setOpen(true)}><Menu /></IconButton>
    </header>
    <Drawer open={open} onClose={() => setOpen(false)}>{sidebar}</Drawer>
  </>;
}
