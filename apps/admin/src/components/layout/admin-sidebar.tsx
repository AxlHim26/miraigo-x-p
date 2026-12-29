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
    <div className="flex h-dvh w-[280px] flex-col gap-6 overflow-hidden bg-[var(--app-sidebar-bg)] px-4 py-6">
      <Link href="/" className="px-2" onClick={() => setOpen(false)}><BrandLogo subtitle="Trang quản trị" /></Link>
      <nav aria-label="Điều hướng quản trị" className="flex flex-1 flex-col gap-6 overflow-y-auto pr-1">
        {groups.map(group => <div className="space-y-1" key={group.name}>
          <div className="flex items-center gap-3 px-4 pb-1 pt-1">
            <p className="eyebrow shrink-0">{group.name}</p>
            <span aria-hidden="true" className="h-px flex-1 bg-[var(--app-border)]" />
          </div>
          {group.items.map(({ path, label, icon: Icon }) => {
            const active = path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(path + "/");
            return <Link key={path} href={path} className="admin-nav-item" aria-current={active ? "page" : undefined}
              data-active={active} onClick={() => setOpen(false)}>
              <Icon fontSize="small" /> {label}
            </Link>;
          })}
        </div>)}
      </nav>
      <div className="flex items-center gap-3 rounded-2xl border border-[var(--app-border)] bg-white p-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-sm font-bold text-[var(--brand-deep)]">
          {profile.username.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{profile.username}</p>
          <p className="text-xs text-[var(--app-muted)]">Quản trị viên</p>
        </div>
        <IconButton size="small" title="Đăng xuất" aria-label="Đăng xuất" disabled={pending} onClick={signOut}
          sx={{ color: "#b42318", "&:hover": { bgcolor: "#fdecea" } }}>
          <Logout fontSize="small"/>
        </IconButton>
      </div>
    </div>
  );
  return <>
    <aside className="sticky top-0 hidden shrink-0 self-start border-r border-[var(--app-border)] lg:block">{sidebar}</aside>
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--app-border)] bg-[var(--app-bg)]/90 px-4 py-3 backdrop-blur lg:hidden">
      <BrandLogo subtitle="Trang quản trị" />
      <IconButton aria-label="Mở menu" onClick={() => setOpen(true)}><Menu /></IconButton>
    </header>
    <Drawer open={open} onClose={() => setOpen(false)}>{sidebar}</Drawer>
  </>;
}
