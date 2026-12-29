import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import BookmarkBorderRoundedIcon from "@mui/icons-material/BookmarkBorderRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import DiamondOutlinedIcon from "@mui/icons-material/DiamondOutlined";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import * as React from "react";

import { useLogout } from "@/features/auth/hooks/use-logout";
import { useLearnerProfile } from "@/features/auth/profile/use-learner-profile";
import WebLink from "@/features/web/components/web-link";

const roleNames = { USER: "Học viên", LECTURER: "Giảng viên", ADMIN: "Quản trị viên" } as const;

const links = [
  { href: "/account/study-progress", label: "Tiến độ học", hint: "Chuỗi ngày học và thời gian học", icon: <BarChartRoundedIcon fontSize="small" /> },
  { href: "/account/achievements", label: "Thành tích", hint: "Huy hiệu đã đạt", icon: <EmojiEventsOutlinedIcon fontSize="small" /> },
  { href: "/account/saved", label: "Đã lưu", hint: "Bài học, từ vựng đã đánh dấu", icon: <BookmarkBorderRoundedIcon fontSize="small" /> },
  { href: "/account/upgrade", label: "Gói nâng cấp", hint: "MiraiGo Premium", icon: <DiamondOutlinedIcon fontSize="small" /> },
];

function Row({ href, label, hint, icon }: { href: string; label: string; hint: string; icon: React.ReactNode }) {
  return (
    <WebLink href={href} className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-white/5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-neutral-300">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium text-slate-900 dark:text-white">{label}</span>
        <span className="block text-[13px] text-slate-500 dark:text-neutral-400">{hint}</span>
      </span>
      <ChevronRightRoundedIcon fontSize="small" className="text-slate-400" />
    </WebLink>
  );
}

export default function AccountPage() {
  const profile = useLearnerProfile();
  const { handleLogout, logoutPending } = useLogout();
  const user = profile.user.data;
  // Accounts made with an email as username read better under the part before the @.
  const name = profile.data.displayName || profile.data.name || user?.username?.split("@")[0] || "Cá nhân";
  const role = user?.role ?? "USER";

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[760px] flex-col gap-5 pb-12">
      <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Cá nhân</h1>

      <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5">
        <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[22px] font-semibold text-[var(--brand-deep)] dark:bg-white/10 dark:text-[var(--brand)]">
          {name[0]?.toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[18px] font-semibold text-slate-900 dark:text-white">{name}</p>
          <p className="truncate text-[14px] text-slate-500 dark:text-neutral-400">{user?.email}</p>
          <p className="mt-2 flex flex-wrap gap-2 text-[12px] font-semibold">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-white/10 dark:text-neutral-300">{roleNames[role]}</span>
            <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[var(--brand-deep)] dark:bg-white/10 dark:text-[var(--brand)]">
              Cấp độ {profile.data.currentLevel} · mục tiêu {profile.data.goal}
            </span>
          </p>
        </div>
        <WebLink href="/account/profile" className="rounded-lg border border-[var(--app-border)] px-4 py-2 text-[14px] font-semibold text-slate-700 transition hover:border-[var(--brand-border)] dark:text-neutral-200">
          Chỉnh sửa hồ sơ
        </WebLink>
      </section>

      {role === "LECTURER" ? (
        <section className="overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)]">
          <Row href="/account/review" label="Duyệt đề thi" hint="Đề JLPT đang chờ giảng viên duyệt" icon={<FactCheckOutlinedIcon fontSize="small" />} />
        </section>
      ) : null}

      <section className="divide-y divide-[var(--app-border)] overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)]">
        {links.map((link) => <Row key={link.href} {...link} />)}
      </section>

      <button type="button" disabled={logoutPending} onClick={() => void handleLogout()}
        className="self-start rounded-lg px-1 text-[14px] font-semibold text-[#B23A3A] hover:underline disabled:opacity-60 dark:text-[#F08A8A]">
        {logoutPending ? "Đang đăng xuất…" : "Đăng xuất"}
      </button>
    </div>
  );
}
