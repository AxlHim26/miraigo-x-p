"use client";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import { useState } from "react";

import { grammarLevels, grammarPoints } from "@/features/grammar/data/catalog";
import WebLink from "@/features/web/components/web-link";
import { lightTones } from "@/features/web/kanji/kanji-tones";
import { useLevelTone } from "@/features/web/kanji/kanji-tones";

const jp = "font-['Noto_Sans_JP',sans-serif]";
const normalize = (text: string) =>
  text.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase().replaceAll("đ", "d");

const searchable = grammarPoints.map((point) => ({
  point,
  text: normalize([point.title, point.meaning, point.structure, ...(point.tags ?? [])].join(" ")),
}));

function LevelCode({ level }: { level: string }) {
  const { tone } = useLevelTone(level);
  return (
    <span className="w-12 shrink-0 text-[22px] font-bold tabular-nums" style={{ color: tone.deep }}>
      {level}
    </span>
  );
}

export default function GrammarOverview() {
  const [search, setSearch] = useState("");
  const term = normalize(search.trim());
  const results = term ? searchable.filter((item) => item.text.includes(term)).slice(0, 30) : [];
  const lessonTotal = grammarLevels.reduce((total, level) => total + level.lessonCount, 0);

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1000px] flex-col pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--app-border)] pb-5">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Ngữ pháp</h1>
          <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">
            {grammarLevels.length} trình độ · {lessonTotal} bài · {grammarPoints.length} mẫu ngữ pháp
          </p>
        </div>
      </div>

      <label className="mt-6 flex items-center gap-3 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2.5 focus-within:border-slate-400">
        <SearchRoundedIcon fontSize="small" className="text-slate-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm mẫu ngữ pháp, ví dụ: ても, mặc dù, điều kiện"
          aria-label="Tìm mẫu ngữ pháp"
          className="min-w-0 flex-1 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
        />
        {search ? (
          <button type="button" onClick={() => setSearch("")} className="text-[13px] text-slate-400 hover:text-slate-700">
            Xoá
          </button>
        ) : null}
      </label>

      {term ? (
        <section className="mt-6" aria-label="Kết quả tìm kiếm">
          <p className="text-[13px] text-slate-500 dark:text-neutral-400">
            {results.length ? `${results.length}${results.length === 30 ? "+" : ""} kết quả` : "Không có mẫu nào khớp."}
          </p>
          <ul className="mt-2 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
            {results.map(({ point }) => {
              const level = grammarLevels.find((item) => item.id === point.levelId);
              return (
                <li key={point.id}>
                  <WebLink
                    href={`/grammar/${point.levelId}?point=${encodeURIComponent(point.id)}`}
                    className="flex items-baseline gap-4 px-1 py-3 transition hover:bg-[var(--app-surface-2)]"
                  >
                    <span className="w-8 shrink-0 text-[13px] font-semibold" style={{ color: lightTones[level?.level ?? "N5"]?.solid }}>
                      {level?.level}
                    </span>
                    <span lang="ja" className={`${jp} min-w-0 flex-1 text-[16px] text-slate-900 dark:text-white`}>
                      {point.title}
                    </span>
                    <span className="hidden min-w-0 flex-1 truncate text-[14px] text-slate-500 sm:block dark:text-neutral-400">{point.meaning}</span>
                  </WebLink>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <section className="mt-8" aria-labelledby="levels-title">
          <h2 id="levels-title" className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">
            Giáo trình
          </h2>
          <ul className="mt-2 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
            {grammarLevels.map((level) => (
              <li key={level.id}>
                <WebLink
                  href={`/grammar/${level.id}`}
                  className="group flex items-center gap-5 px-1 py-5 transition hover:bg-[var(--app-surface-2)]"
                >
                  <LevelCode level={level.level} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold text-slate-950 dark:text-white">{level.title}</span>
                    <span className="mt-0.5 block text-[14px] text-slate-500 dark:text-neutral-400">{level.source}</span>
                  </span>
                  <span className="hidden text-right text-[14px] tabular-nums text-slate-500 sm:block dark:text-neutral-400">
                    {level.lessonCount} bài · {level.grammarCount} mẫu
                  </span>
                  <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600">→</span>
                </WebLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
