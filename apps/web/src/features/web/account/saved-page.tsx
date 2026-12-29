import { useQuery } from "@tanstack/react-query";
import * as React from "react";

import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useHomeData } from "@/features/home/hooks/use-home-data";
import { savedItemsApi } from "@/integrations/api/learner-state";
import { Empty, LinkRow, Panel, Segments, SubPage } from "@/features/web/account/account-shared";

const tabs = ["Bài học", "Đề JLPT", "Từ vựng"] as const;

/** What the learner bookmarked on web or app (`/api/v1/me/saved-items`). */
export default function SavedPage() {
  const [tab, setTab] = React.useState<(typeof tabs)[number]>("Bài học");
  const userId = useCurrentUser().data?.id;
  const saved = useQuery({ queryKey: ["account", "saved-items", userId], queryFn: () => savedItemsApi.list(), enabled: userId !== undefined });
  const courses = useHomeData();
  const keys = saved.data ?? [];

  const lessons = keys.flatMap((key) => {
    const match = /^lesson\.(\d+)\.(\d+)$/.exec(key);
    if (!match) return [];
    const course = courses.data?.find((item) => item.id === Number(match[1]));
    const lesson = (course?.chapters ?? []).flatMap((chapter) => (chapter.sections ?? []).flatMap((section) => section.lessons ?? []))
      .find((item) => item.id === Number(match[2]));
    return [{ key, href: `/courses/${match[1]}/lessons/${match[2]}`, title: lesson?.title ?? `Bài học #${match[2]}`, subtitle: course?.name }];
  });
  const exams = keys.flatMap((key) => {
    const match = /^jlpt\.(\d+)$/.exec(key);
    return match ? [{ key, href: `/practice/jlpt/exam/${match[1]}`, title: `Đề JLPT #${match[1]}`, subtitle: undefined }] : [];
  });
  const words = keys.filter((key) => key.startsWith("word.")).length;
  const rows = tab === "Bài học" ? lessons : tab === "Đề JLPT" ? exams : [];

  return (
    <SubPage title="Đã lưu" subtitle="Những gì bạn đã đánh dấu trên web hoặc ứng dụng.">
      <Segments options={tabs} value={tab} onChange={setTab} />
      {saved.isPending ? <p className="text-[14px] text-slate-400">Đang tải…</p>
        : saved.isError ? <p className="text-[14px] text-[#B23A3A]">Không tải được mục đã lưu.</p>
        : tab === "Từ vựng" ? (
          words ? <Panel className="p-0"><LinkRow href="/vocabulary" title={`${words} từ vựng yêu thích`} subtitle="Ôn lại trong mục Từ vựng" /></Panel>
            : <Empty>Chưa có từ vựng yêu thích.</Empty>
        ) : rows.length ? (
          <Panel className="divide-y divide-[var(--app-border)] p-0">
            {rows.map(({ key, ...row }) => <LinkRow key={key} {...row} />)}
          </Panel>
        ) : <Empty>{tab === "Bài học" ? "Chưa lưu bài học nào." : "Chưa lưu đề JLPT nào."}</Empty>}
    </SubPage>
  );
}
