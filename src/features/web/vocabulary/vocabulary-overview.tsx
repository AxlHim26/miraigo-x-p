import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ExploreOutlinedIcon from "@mui/icons-material/ExploreOutlined";
import LibraryAddOutlinedIcon from "@mui/icons-material/LibraryAddOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { getVocabularyCatalog, type VocabularyCourse } from "@/features/vocabulary/services/vocabulary-service";
import {
  listVocabularySets,
  setsKey,
  vocabularyLevels,
  type VocabularySet,
} from "@/features/vocabulary/services/vocabulary-sets-service";
import WebLink from "@/features/web/components/web-link";
import { useLevelTone } from "@/features/web/kanji/kanji-tones";
import { useLayoutStore } from "@/features/web/layout/layout-store";
import { cn } from "@/features/web/styles/cn";

import VocabularySetBuilder from "./vocabulary-set-builder";

const normalize = (text: string) =>
  text.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase().replaceAll("đ", "d");

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
};

type Sort = "recent" | "name" | "size";

export default function VocabularyOverview() {
  const [builderOpen, setBuilderOpen] = useState(false);
  const createSetOpen = useLayoutStore((state) => state.createSetOpen);
  const setCreateSetOpen = useLayoutStore((state) => state.setCreateSetOpen);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<string>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [...setsKey, "list", false],
    queryFn: ({ signal }) => listVocabularySets(false, signal),
  });

  // The vocabulary courses of the phone app (the same catalogue, read from the same backend).
  const appCourses = useQuery({
    queryKey: ["vocabulary", "catalog", "overview"],
    queryFn: ({ signal }) => getVocabularyCatalog(0, signal),
  });

  const sets = data ?? [];
  const totalWords = sets.reduce((total, set) => total + set.wordCount, 0);
  const term = normalize(search.trim());
  const visible = sets
    .filter((set) => (level === "all" || set.level === level) && (!term || normalize(`${set.title} ${set.description ?? ""}`).includes(term)))
    .sort((a, b) =>
      sort === "name" ? a.title.localeCompare(b.title, "vi") : sort === "size" ? b.wordCount - a.wordCount : b.updatedAt.localeCompare(a.updatedAt),
    );

  const openBuilder = () => setBuilderOpen(true);
  const closeBuilder = () => {
    setBuilderOpen(false);
    setCreateSetOpen(false);
  };

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1000px] flex-col pb-12">
      <div className="relative h-44 overflow-hidden rounded-[22px] border border-[var(--app-border)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1600&q=80')] bg-cover bg-center saturate-[0.65]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(142,59,64,0.55),rgba(142,59,64,0.12)_55%,transparent)] dark:bg-[linear-gradient(90deg,rgba(20,12,13,0.75),rgba(20,12,13,0.35))]" />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-deep)]">
            <MenuBookOutlinedIcon />
          </span>
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-tight text-slate-950 dark:text-white">Thư viện của tôi</h1>
            <p className="text-[15px] text-slate-500 dark:text-neutral-400">
              {data ? `${sets.length} bộ từ · ${totalWords} từ vựng` : "Bộ từ vựng cá nhân"}
            </p>
          </div>
        </div>
        <WebLink
          href="/vocabulary/community"
          className="flex items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2.5 text-[14px] font-semibold text-slate-800 transition hover:border-[var(--brand-border)] hover:text-[var(--brand-deep)] dark:text-neutral-100"
        >
          <ExploreOutlinedIcon sx={{ fontSize: 18 }} /> Khám phá Cộng đồng
        </WebLink>
      </div>

      <div className="mt-10 flex items-center justify-between gap-4">
        <h2 className="text-[18px] font-semibold text-slate-950 dark:text-white">Bộ từ của bạn</h2>
        <button
          type="button"
          onClick={openBuilder}
          className="flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)]"
        >
          <AddRoundedIcon sx={{ fontSize: 18 }} /> Tạo bộ từ mới
        </button>
      </div>

      {isLoading ? (
        <ul className="mt-4 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
          {[0, 1, 2].map((item) => (
            <li key={item} className="flex items-center gap-4 py-5">
              <span className="h-4 w-48 animate-pulse rounded bg-[var(--app-surface-2)]" />
              <span className="ml-auto h-4 w-16 animate-pulse rounded bg-[var(--app-surface-2)]" />
            </li>
          ))}
        </ul>
      ) : isError ? (
        <div className="py-24 text-center">
          <p className="text-[15px] text-slate-600 dark:text-neutral-300">Không tải được thư viện.</p>
          <button type="button" onClick={() => void refetch()} className="mt-3 text-[14px] font-semibold underline underline-offset-4">
            Thử lại
          </button>
        </div>
      ) : sets.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-[22px] border border-[var(--app-border)] bg-[var(--app-surface)] px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-deep)]">
            <LibraryAddOutlinedIcon />
          </span>
          <p className="mt-4 text-[17px] font-semibold text-slate-900 dark:text-white">Chưa có bộ từ nào</p>
          <p className="mt-1 max-w-[400px] text-[15px] text-slate-500 dark:text-neutral-400">
            Tạo bộ từ của riêng bạn, hoặc sao chép một bộ có sẵn từ cộng đồng để bắt đầu học.
          </p>
          <div className="mt-6 flex gap-3 text-[14px] font-semibold">
            <button type="button" onClick={openBuilder} className="rounded-xl bg-[var(--brand)] px-4 py-2.5 text-white transition hover:bg-[var(--brand-deep)]">
              Tạo bộ từ đầu tiên
            </button>
            <WebLink
              href="/vocabulary/community"
              className="rounded-xl border border-[var(--app-border)] px-4 py-2.5 text-slate-800 transition hover:border-[var(--brand-border)] hover:text-[var(--brand-deep)] dark:text-neutral-100"
            >
              Xem bộ từ cộng đồng
            </WebLink>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-[14px]">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm bộ từ…"
              aria-label="Tìm bộ từ"
              className="min-w-[200px] flex-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-400 dark:text-white"
            />
            <div className="flex gap-1" role="group" aria-label="Cấp độ">
              {["all", ...vocabularyLevels].map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={level === item}
                  onClick={() => setLevel(item)}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 font-medium transition",
                    level === item ? "bg-[var(--app-surface-2)] text-slate-950 dark:text-white" : "text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white",
                  )}
                >
                  {item === "all" ? "Tất cả" : item}
                </button>
              ))}
            </div>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              aria-label="Sắp xếp"
              className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-2 text-slate-900 dark:text-white"
            >
              <option value="recent">Mới cập nhật</option>
              <option value="name">Theo tên</option>
              <option value="size">Nhiều từ nhất</option>
            </select>
          </div>

          {visible.length ? (
            <ul className="mt-4 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
              {visible.map((set) => (
                <SetRow key={set.id} set={set} />
              ))}
            </ul>
          ) : (
            <p className="py-16 text-center text-[15px] text-slate-500">Không có bộ từ nào khớp.</p>
          )}
        </>
      )}

      {appCourses.data?.courses.length ? (
        <section className="mt-12" aria-label="Từ vựng trong app">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[18px] font-semibold text-slate-950 dark:text-white">Từ vựng trong app</h2>
            <p className="text-[13px] text-slate-500 dark:text-neutral-400">
              {appCourses.data.courses.length} khoá · {appCourses.data.courses.reduce((total, course) => total + course.totalWords, 0)} từ, giống bản điện thoại
            </p>
          </div>
          <ul className="mt-4 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
            {appCourses.data.courses.map((course) => (
              <CourseRow key={course.id} course={course} />
            ))}
          </ul>
        </section>
      ) : null}

      {(builderOpen || createSetOpen) && <VocabularySetBuilder open onClose={closeBuilder} />}
    </div>
  );
}

function CourseRow({ course }: { course: VocabularyCourse }) {
  const { tone } = useLevelTone(course.level ?? "N5");
  return (
    <li>
      <WebLink
        href={`/vocabulary/${course.id}`}
        className="group flex items-center gap-5 px-1 py-4 transition hover:bg-[var(--app-surface-2)]"
      >
        <span className="w-9 shrink-0 text-[14px] font-bold" style={{ color: tone.deep }}>
          {course.level}
        </span>
        <span className="min-w-0 flex-1 truncate text-[16px] font-semibold text-slate-950 dark:text-white">{course.title}</span>
        <span className="w-20 text-right text-[14px] tabular-nums text-slate-600 dark:text-neutral-300">{course.totalWords} từ</span>
        <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600">→</span>
      </WebLink>
    </li>
  );
}

function SetRow({ set }: { set: VocabularySet }) {
  const { tone } = useLevelTone(set.level ?? "N5");
  return (
    <li>
      <WebLink
        href={`/vocabulary/sets/${encodeURIComponent(set.id)}`}
        className="group flex items-center gap-5 px-1 py-4 transition hover:bg-[var(--app-surface-2)]"
      >
        <span className="w-9 shrink-0 text-[14px] font-bold" style={{ color: set.level ? tone.deep : undefined }}>
          {set.level ?? "—"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-semibold text-slate-950 dark:text-white">{set.title}</span>
          {set.description ? (
            <span className="mt-0.5 block truncate text-[14px] text-slate-500 dark:text-neutral-400">{set.description}</span>
          ) : null}
        </span>
        <span className="hidden w-28 text-right text-[13px] text-slate-400 sm:block">{formatDate(set.updatedAt)}</span>
        <span className="w-20 text-right text-[14px] tabular-nums text-slate-600 dark:text-neutral-300">{set.wordCount} từ</span>
        <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600">→</span>
      </WebLink>
    </li>
  );
}
