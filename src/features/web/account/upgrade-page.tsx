import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import * as React from "react";

import { Panel, PanelTitle, SubPage, primaryButton } from "@/features/web/account/account-shared";
import { cn } from "@/features/web/styles/cn";

const benefits = [
  "Toàn bộ khóa học N5 – N1",
  "Tạo bài đọc và bài luyện bằng AI không giới hạn",
  "Đề thi JLPT đầy đủ các phần",
  "Trò chuyện và luyện nói với AI không giới hạn",
];

const plans = [
  { id: "1m", period: "1 tháng", price: "49.000₫", note: "" },
  { id: "3m", period: "3 tháng", price: "129.000₫", note: "Tiết kiệm 12%" },
  { id: "12m", period: "12 tháng", price: "399.000₫", note: "Tiết kiệm 32%" },
] as const;

/** Plans for reference only: payment is not open yet, everything is still free. */
export default function UpgradePage() {
  const [selected, setSelected] = React.useState<(typeof plans)[number]["id"]>("12m");
  return (
    <SubPage title="Gói nâng cấp" subtitle="MiraiGo Premium mở khóa toàn bộ nội dung và tính năng AI.">
      <Panel>
        <PanelTitle>Quyền lợi</PanelTitle>
        <ul className="grid gap-3 sm:grid-cols-2">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2.5 text-[14px] text-slate-700 dark:text-neutral-200">
              <CheckRoundedIcon sx={{ fontSize: 18 }} className="mt-0.5 text-[var(--brand)]" />
              {benefit}
            </li>
          ))}
        </ul>
      </Panel>

      <div role="radiogroup" aria-label="Chọn gói" className="grid gap-3 sm:grid-cols-3">
        {plans.map((plan) => (
          <button key={plan.id} type="button" role="radio" aria-checked={selected === plan.id} onClick={() => setSelected(plan.id)}
            className={cn("flex flex-col gap-1 rounded-2xl border bg-[var(--app-surface)] p-5 text-left transition",
              selected === plan.id ? "border-[var(--brand)] ring-2 ring-[var(--brand-soft)]" : "border-[var(--app-border)] hover:border-[var(--brand-border)]")}>
            <span className="text-[14px] font-medium text-slate-600 dark:text-neutral-300">{plan.period}</span>
            <span className="text-[22px] font-bold tracking-tight text-slate-950 dark:text-white">{plan.price}</span>
            <span className="h-5 text-[13px] font-medium text-[var(--brand-deep)] dark:text-[var(--brand)]">{plan.note}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-slate-500 dark:text-neutral-400">Thanh toán chưa mở. Hiện mọi tính năng vẫn dùng miễn phí.</p>
        <button type="button" disabled className={primaryButton}>Sắp mở thanh toán</button>
      </div>
    </SubPage>
  );
}
