import * as React from "react";

import { genders, levels, useLearnerProfile } from "@/features/auth/profile/use-learner-profile";
import { Choices, Panel, PanelTitle, SubPage, inputClass, primaryButton } from "@/features/web/account/account-shared";
import { cn } from "@/features/web/styles/cn";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-slate-600 dark:text-neutral-300">{label}</span>
      {children}
    </label>
  );
}

function Form({ profile }: { profile: ReturnType<typeof useLearnerProfile> }) {
  const [draft, setDraft] = React.useState({
    name: profile.data.name,
    displayName: profile.data.displayName,
    birthDate: profile.data.birthDate,
    gender: profile.data.gender,
    currentLevel: profile.data.currentLevel,
    goal: profile.data.goal,
    minutes: profile.data.minutes,
  });
  const [message, setMessage] = React.useState<{ ok: boolean; text: string } | null>(null);
  const update = (patch: Partial<typeof draft>) => {
    setMessage(null);
    setDraft((current) => ({ ...current, ...patch }));
  };
  const today = new Date().toISOString().slice(0, 10);
  const valid = draft.minutes >= 5 && draft.minutes <= 180 && (!draft.birthDate || draft.birthDate <= today);

  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => {
      event.preventDefault();
      if (!valid) return;
      void profile.save({ ...draft, name: draft.name.trim(), displayName: draft.displayName.trim() }).then(
        () => setMessage({ ok: true, text: "Đã lưu hồ sơ." }),
        () => setMessage({ ok: false, text: "Chưa lưu được hồ sơ. Kiểm tra lại độ dài tên." }),
      );
    }}>
      <Panel>
        <PanelTitle>Thông tin cá nhân</PanelTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Họ và tên">
            <input className={inputClass} value={draft.name} maxLength={100} onChange={(e) => update({ name: e.target.value })} />
          </Field>
          <Field label="Tên hiển thị">
            <input className={inputClass} value={draft.displayName} maxLength={60} onChange={(e) => update({ displayName: e.target.value })} />
          </Field>
          <Field label="Ngày sinh">
            <input type="date" className={inputClass} value={draft.birthDate} max={today} onChange={(e) => update({ birthDate: e.target.value })} />
          </Field>
        </div>
        <div className="mt-5">
          <Choices label="Giới tính" options={genders} value={draft.gender} onChange={(gender) => update({ gender })} />
        </div>
      </Panel>

      <Panel className="flex flex-col gap-5">
        <PanelTitle>Học tập</PanelTitle>
        <Choices label="Cấp độ hiện tại" options={levels} value={draft.currentLevel} onChange={(currentLevel) => update({ currentLevel })} />
        <Choices label="Cấp độ mục tiêu" options={levels} value={draft.goal} onChange={(goal) => update({ goal })} />
        <Field label="Mục tiêu mỗi ngày (phút, 5–180)">
          <input type="number" min={5} max={180} className={cn(inputClass, "w-32")} value={draft.minutes}
            onChange={(e) => update({ minutes: Number(e.target.value) })} />
        </Field>
      </Panel>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {message ? (
          <p role="status" className={message.ok ? "text-[14px] text-[#2F6B45] dark:text-[#9BD3AE]" : "text-[14px] text-[#B23A3A]"}>{message.text}</p>
        ) : !valid ? <p className="text-[14px] text-[#B23A3A]">Kiểm tra lại ngày sinh và số phút.</p> : null}
        <button type="submit" className={primaryButton} disabled={!valid || profile.saving}>{profile.saving ? "Đang lưu…" : "Lưu thay đổi"}</button>
      </div>
    </form>
  );
}

export default function ProfileEditPage() {
  const profile = useLearnerProfile();
  return (
    <SubPage title="Hồ sơ" subtitle="Tên hiển thị, thông tin cá nhân và mục tiêu học.">
      {profile.query.isSuccess ? <Form key={profile.query.dataUpdatedAt} profile={profile} />
        : <p className="text-[14px] text-slate-400">{profile.query.isError ? "Không tải được hồ sơ." : "Đang tải…"}</p>}
    </SubPage>
  );
}
