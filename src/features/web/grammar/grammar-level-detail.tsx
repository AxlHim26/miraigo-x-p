"use client";

import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";
import { useLocalSearchParams } from "expo-router";
import Head from "expo-router/head";
import { useEffect, useRef, useState } from "react";

import { grammarLevels, grammarPoints } from "@/features/grammar/data/catalog";
import type { GrammarPoint } from "@/features/grammar/types/catalog";
import WebLink from "@/features/web/components/web-link";
import { BackLink } from "@/features/web/components/back-link";
import { useLevelTone, withAlpha } from "@/features/web/kanji/kanji-tones";
import { cn } from "@/features/web/styles/cn";

const jp = "font-['Noto_Sans_JP',sans-serif]";
const normalize = (text: string) =>
  text.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase().replaceAll("đ", "d");

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

export default function GrammarLevelDetail({ levelId }: { levelId: string }) {
  const { point: pointParam } = useLocalSearchParams<{ point?: string }>();
  const level = grammarLevels.find((item) => item.id.toLowerCase() === levelId?.toLowerCase());
  const points = grammarPoints.filter((point) => point.levelId.toLowerCase() === levelId?.toLowerCase());
  const { tone } = useLevelTone(level?.level ?? "N5");

  const [search, setSearch] = useState("");
  const [lesson, setLesson] = useState<number | "all">("all");
  const [selectedId, setSelectedId] = useState(() => (points.some((point) => point.id === pointParam) ? pointParam! : points[0]?.id));
  const detailRef = useRef<HTMLElement>(null);

  const term = normalize(search.trim());
  const lessons = [...new Set(points.map((point) => point.lesson))].sort((a, b) => a - b);
  const visible = points.filter(
    (point) =>
      (lesson === "all" || point.lesson === lesson) &&
      (!term || normalize([point.title, point.meaning, point.structure].join(" ")).includes(term)),
  );
  const groups = lessons
    .map((number) => ({ number, items: visible.filter((point) => point.lesson === number) }))
    .filter((group) => group.items.length);
  const selected = points.find((point) => point.id === selectedId) ?? visible[0];
  const position = selected ? visible.findIndex((point) => point.id === selected.id) : -1;

  const select = (point: GrammarPoint | undefined) => {
    if (!point) return;
    setSelectedId(point.id);
    detailRef.current?.scrollTo({ top: 0 });
    document.getElementById(`gp-${point.id}`)?.scrollIntoView({ block: "nearest" });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
      if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault();
        select(visible[position + 1]);
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault();
        select(visible[position - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!level) {
    return (
      <p className="mg-reset py-24 text-center text-[15px] text-slate-500">
        Không tìm thấy giáo trình này. <WebLink href="/grammar" className="font-semibold underline">Về Ngữ pháp</WebLink>
      </p>
    );
  }

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1180px] flex-col pb-12 lg:h-[calc(100dvh-4rem)] lg:overflow-hidden lg:pb-0">
      <Head><title>{`Ngữ pháp | ${level.title}`}</title></Head>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--app-border)] pb-5">
        <div>
          <BackLink href="/grammar" label="Ngữ pháp" />
          <h1 className="mt-1 flex items-baseline gap-3 text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">
            <span style={{ color: tone.deep }}>{level.level}</span>
            {level.title.replace(/^Ngữ pháp\s+N\d\s*-\s*/i, "")}
          </h1>
          <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">
            {level.source} · {lessons.length} bài · {points.length} mẫu
          </p>
        </div>
      </div>

      <div className="grid gap-10 pt-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[340px_minmax(0,1fr)]">
        <nav aria-label="Danh sách mẫu ngữ pháp" className="flex flex-col lg:min-h-0">
          <div className="flex gap-2">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Lọc mẫu…"
              aria-label="Lọc mẫu ngữ pháp"
              className="min-w-0 flex-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-[14px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-400 dark:text-white"
            />
            <select
              value={lesson}
              onChange={(event) => setLesson(event.target.value === "all" ? "all" : Number(event.target.value))}
              aria-label="Lọc theo bài"
              className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-2 text-[14px] text-slate-900 dark:text-white"
            >
              <option value="all">Tất cả bài</option>
              {lessons.map((number) => (
                <option key={number} value={number}>
                  Bài {number}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:pb-8 lg:pr-2 [scrollbar-width:thin]">
            {groups.length ? (
              groups.map((group) => (
                <section key={group.number} className="mb-4">
                  <h2 className="sticky top-0 z-10 bg-[var(--app-bg)] py-1.5 text-[12px] font-semibold text-slate-400">Bài {group.number}</h2>
                  <ul>
                    {group.items.map((point) => {
                      const active = point.id === selected?.id;
                      return (
                        <li key={point.id} id={`gp-${point.id}`}>
                          <button
                            type="button"
                            onClick={() => select(point)}
                            aria-current={active ? "true" : undefined}
                            className={cn(
                              "w-full border-l-2 py-2 pl-3 pr-2 text-left transition",
                              active ? "bg-[var(--app-surface)]" : "border-transparent hover:bg-[var(--app-surface-2)]",
                            )}
                            style={active ? { borderLeftColor: tone.solid } : undefined}
                          >
                            <span lang="ja" className={`${jp} block text-[15px] text-slate-900 dark:text-white`}>
                              {point.title}
                            </span>
                            <span className="mt-0.5 block truncate text-[13px] text-slate-500 dark:text-neutral-400">{point.meaning}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            ) : (
              <p className="py-10 text-center text-[14px] text-slate-500">Không có mẫu nào khớp.</p>
            )}
          </div>
        </nav>

        <article
          ref={detailRef}
          className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:border-l lg:border-[var(--app-border)] lg:pb-8 lg:pl-10 lg:pr-2 [scrollbar-width:thin]"
        >
          {selected ? (
            <>
              <p className="text-[13px] text-slate-400">
                Bài {selected.lesson}
                {position >= 0 ? ` · ${position + 1} / ${visible.length}` : ""}
              </p>
              <h2 lang="ja" className={`${jp} mt-2 text-[34px] font-bold leading-tight text-slate-950 dark:text-white`}>
                {selected.title}
              </h2>
              <p className="mt-2 text-[17px] text-slate-700 dark:text-neutral-300">{selected.meaning}</p>
              {selected.tags?.length ? (
                <p className="mt-2 text-[13px] text-slate-400">{selected.tags.map((tag) => `#${tag}`).join("  ")}</p>
              ) : null}

              <h3 className="mt-8 text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Cấu trúc</h3>
              <p
                lang="ja"
                className={`${jp} mt-2 border-l-2 py-1 pl-4 text-[18px] font-medium text-slate-900 dark:text-white`}
                style={{ borderLeftColor: tone.solid }}
              >
                {selected.structure}
              </p>

              {selected.notes ? (
                <>
                  <h3 className="mt-8 text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Ghi chú</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-700 dark:text-neutral-300">{selected.notes}</p>
                </>
              ) : null}

              <h3 className="mt-8 text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Ví dụ</h3>
              <ol className="mt-2 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
                {selected.examples.map((example, index) => (
                  <li key={index} className="flex gap-4 py-4">
                    <span className="w-5 shrink-0 pt-1 text-[13px] tabular-nums text-slate-400">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p lang="ja" className={`${jp} text-[18px] text-slate-950 dark:text-white`}>
                        {example.japanese}
                      </p>
                      {example.reading && example.reading !== example.japanese ? (
                        <p lang="ja" className={`${jp} mt-0.5 text-[13px] text-slate-400`}>
                          {example.reading}
                        </p>
                      ) : null}
                      <p className="mt-1.5 text-[15px] text-slate-600 dark:text-neutral-400">{example.vietnamese}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speak(example.japanese)}
                      aria-label={`Nghe câu ví dụ ${index + 1}`}
                      className="h-8 w-8 shrink-0 rounded-full text-slate-400 transition hover:bg-[var(--app-surface-2)] hover:text-slate-800 dark:hover:text-white"
                    >
                      <VolumeUpOutlinedIcon sx={{ fontSize: 18 }} />
                    </button>
                  </li>
                ))}
              </ol>

              <div className="mt-6 flex items-center justify-between text-[14px] font-semibold">
                <button
                  type="button"
                  onClick={() => select(visible[position - 1])}
                  disabled={position <= 0}
                  className="rounded-lg px-3 py-2 text-slate-600 hover:bg-[var(--app-surface-2)] disabled:opacity-30 dark:text-neutral-300"
                >
                  ← Mẫu trước
                </button>
                <span className="text-[12px] font-normal text-slate-400">↑ ↓ để chuyển mẫu</span>
                <button
                  type="button"
                  onClick={() => select(visible[position + 1])}
                  disabled={position < 0 || position >= visible.length - 1}
                  className="rounded-lg px-3 py-2 disabled:opacity-30"
                  style={{ color: tone.deep, backgroundColor: withAlpha(tone.solid, 0.08) }}
                >
                  Mẫu sau →
                </button>
              </div>
            </>
          ) : (
            <p className="py-24 text-center text-[15px] text-slate-500">Chọn một mẫu ngữ pháp bên trái.</p>
          )}
        </article>
      </div>
    </div>
  );
}
