import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import * as React from "react";

import { getJlptExam, getJlptHistory, startJlptAttempt } from "@/features/practice/services/jlpt-service";
import WebLink from "@/features/web/components/web-link";
import { useRouter } from "@/features/web/components/web-router";
import { AttemptList, Crumbs, IconTile, SectionTitle, jp } from "@/features/web/practice/jlpt-web-ui";
import { isMockExamId, mockExamDetail } from "@/features/web/practice/jlpt-mock";
import { parseRouteId } from "@/shared/utils/route-id";

const BAD = "#B23A3A";

/** Vietnamese name for a section, read from its Japanese title. */
function skillName(title: string, type: string) {
  const parts: string[] = [];
  if (/文字|語彙/.test(title)) parts.push("Từ vựng, Kanji");
  if (/文法/.test(title)) parts.push("Ngữ pháp");
  if (/読解/.test(title)) parts.push("Đọc hiểu");
  if (/聴解/.test(title)) parts.push("Nghe hiểu");
  if (parts.length) return parts.join(" · ");
  return { LISTENING: "Nghe hiểu", READING: "Đọc hiểu", GRAMMAR_KNOWLEDGE: "Ngữ pháp", LANGUAGE_KNOWLEDGE: "Từ vựng, Kanji" }[type] ?? type;
}

/** "言語知識（文字・語彙）" → "文字・語彙": the part that names the skill. */
const shortJp = (title: string) => title.replace(/言語知識/, "").replace(/[（）()]/g, "").replace(/^・/, "") || title;

/** One kanji standing for the skill: 聴 listening, 読 reading, 文 grammar, 語 vocabulary. */
function skillMark(name: string) {
  if (/Nghe/.test(name)) return "聴";
  if (/Ngữ pháp/.test(name)) return "文";
  if (/Đọc/.test(name)) return "読";
  return "語";
}

const Mark = ({ children }: { children: string }) => (
  <span lang="ja" className={`${jp} text-[20px] font-bold leading-none`}>
    {children}
  </span>
);

export default function JlptExamWeb() {
  const { examId } = useLocalSearchParams<{ examId: string }>();
  const id = parseRouteId(examId);
  const mock = id !== null && isMockExamId(id);
  const router = useRouter();
  const queryClient = useQueryClient();

  const exam = useQuery({
    queryKey: ["jlpt", "exam", id],
    queryFn: ({ signal }) => (mock ? mockExamDetail(id!)! : getJlptExam(id!, signal)),
    enabled: id !== null,
    staleTime: 60_000,
  });
  const history = useQuery({ queryKey: ["jlpt-history"], queryFn: ({ signal }) => getJlptHistory(signal) });
  const start = useMutation({
    mutationFn: (examId: number) => startJlptAttempt(examId),
    onSuccess: (session, _examId) => {
      queryClient.setQueryData(["jlpt", "attempt", session.attemptId], session);
      void queryClient.invalidateQueries({ queryKey: ["jlpt", "history"] });
      void queryClient.invalidateQueries({ queryKey: ["jlpt-history"] });
    },
  });

  const level = exam.data?.level.toUpperCase() ?? "N5";

  const open = (sectionId?: number) => {
    if (!exam.data) return;
    if (mock) {
      // Preview exams open the answer screen without saving anything.
      router.push(`/practice/jlpt/attempt/preview-${exam.data.id}${sectionId ? `?section=${sectionId}` : ""}`);
      return;
    }
    start.mutate(exam.data.id, {
      onSuccess: (session) =>
        router.push(`/practice/jlpt/attempt/${session.attemptId}${sectionId ? `?section=${sectionId}` : ""}`),
    });
  };

  if (id === null || exam.isError) {
    return (
      <div className="mg-reset mx-auto w-full max-w-[1100px] py-10 text-[15px] text-slate-500">
        {id === null ? "Không tìm thấy đề thi." : "Không tải được đề thi."}{" "}
        <WebLink href="/practice/jlpt" className="font-semibold text-[var(--brand-deep)]">
          Về Luyện thi JLPT
        </WebLink>
      </div>
    );
  }
  if (!exam.data) return <div className="mg-reset mx-auto w-full max-w-[1100px] py-10 text-[14px] text-slate-400">Đang tải…</div>;

  const data = exam.data;
  const questionTotal = data.sections.reduce((sum, section) => sum + section.questions.length, 0);
  const attempts = (history.data ?? []).filter((attempt) => attempt.examId === data.id);
  const lastAttempt = attempts[0];

  const skills = data.sections.map((section) => skillName(section.title, section.sectionType));
  const skillCount = new Set(skills.flatMap((name) => name.split(/ · |, /))).size;
  const info: [string, React.ReactNode][] = [
    ["Cấp độ", <span key="v" className="rounded-lg bg-[var(--brand-soft)] px-2.5 py-1 text-[13px] font-bold text-[var(--brand-deep)]">{level}</span>],
    ["Kỳ thi", `${data.examMonth}/${data.examYear}`],
    ["Số phần", `${data.sections.length} phần`],
    ["Thời gian (toàn đề)", `${data.totalDurationMinutes} phút`],
    ["Số câu", `${questionTotal} câu`],
  ];

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1100px] flex-col pb-14">
      <Crumbs items={[{ label: "Luyện thi JLPT", href: "/practice/jlpt" }, { label: `JLPT ${level}`, href: `/practice/jlpt/${level.toLowerCase()}` }, { label: data.title }]} />

      <header className="mt-7 flex items-center gap-6">
        <IconTile size={88}>
          <span className="text-[30px] font-bold tracking-tight">{level}</span>
        </IconTile>
        <div className="min-w-0">
          <h1 className="text-[30px] font-bold tracking-tight text-slate-950 dark:text-white">{data.title}</h1>
          <p className="mt-1 text-[16px] text-slate-500 dark:text-neutral-400">Đề thi thử bám sát cấu trúc JLPT {level}</p>
        </div>
      </header>

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="jlpt-exam-modes">
          <SectionTitle id="jlpt-exam-modes">Chế độ làm bài</SectionTitle>
          {start.isError ? (
            <p role="alert" className="mb-3 text-[14px]" style={{ color: BAD }}>
              Chưa mở được bài thi. Hãy thử lại.
            </p>
          ) : null}
          <ul className="flex flex-col gap-3">
            <li
              className="flex items-center gap-5 rounded-2xl border border-[var(--brand-border)] px-5 py-4"
              style={{ backgroundColor: "color-mix(in srgb, var(--brand-soft) 55%, transparent)" }}
            >
              <IconTile>
                <Mark>全</Mark>
              </IconTile>
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-semibold text-slate-950 dark:text-white">Làm toàn bộ đề</p>
                <p className="mt-1 text-[14px] text-slate-500 dark:text-neutral-400">
                  {skillCount} kỹ năng · Khoảng {data.totalDurationMinutes} phút
                </p>
              </div>
              <button
                type="button"
                onClick={() => open()}
                disabled={start.isPending}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-50"
              >
                {lastAttempt && lastAttempt.status !== "SUBMITTED" ? "Làm tiếp" : "Bắt đầu"}
              </button>
            </li>
            {data.sections.map((section, index) => (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => open(section.id)}
                  disabled={start.isPending}
                  className="flex w-full items-center gap-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-5 py-4 text-left transition hover:border-[var(--brand-border)] disabled:opacity-60"
                >
                  <IconTile>
                    <Mark>{skillMark(skills[index]!)}</Mark>
                  </IconTile>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold text-slate-950 dark:text-white">
                      {skills[index]} <span lang="ja" className={`${jp} font-medium`}>({shortJp(section.title)})</span>
                    </span>
                    <span className="mt-1 block text-[14px] text-slate-500 dark:text-neutral-400">
                      {section.durationMinutes} phút · {section.questions.length} câu
                    </span>
                  </span>
                  <ChevronRightRoundedIcon className="text-slate-400" />
                </button>
              </li>
            ))}
          </ul>

          {attempts.length ? (
            <div className="mt-10">
              <SectionTitle id="jlpt-exam-history">Lần làm đề này</SectionTitle>
              <AttemptList attempts={attempts} showLevel={false} empty="" />
            </div>
          ) : null}
        </section>

        <aside aria-labelledby="jlpt-exam-info" className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6">
          <h2 id="jlpt-exam-info" className="border-b border-[var(--app-border)] pb-4 text-[20px] font-bold text-slate-950 dark:text-white">
            Thông tin đề
          </h2>
          <dl className="divide-y divide-[var(--app-border)] border-b border-[var(--app-border)]">
            {info.map(([label, value]) => (
              <div key={label} className="flex items-center gap-3 py-3.5 text-[15px]">
                <dt className="flex-1 text-slate-600 dark:text-neutral-300">{label}</dt>
                <dd className="font-medium text-slate-950 dark:text-white">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 rounded-xl bg-[var(--app-surface-2)] p-4">
            <div>
              <p className="text-[15px] font-semibold text-slate-900 dark:text-white">Cấu trúc đề</p>
              <p className="mt-1 text-[14px] leading-relaxed text-slate-500 dark:text-neutral-400">
                Bám sát định dạng bài thi JLPT {level} chính thức ({skills.join(" · ")}). Mỗi phần có thời gian riêng.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
