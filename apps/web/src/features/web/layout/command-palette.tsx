"use client";

import Dialog from "@mui/material/Dialog";
import { useQuery } from "@tanstack/react-query";
import * as React from "react";
import { useShallow } from "zustand/react/shallow";

import { grammarLevels, grammarPoints } from "@/features/grammar/data/catalog";
import { allKanji } from "@/features/kanji/data/catalog";
import { flashcardWords } from "@/features/practice/data/flashcard-data";
import { listVocabularySets, setsKey } from "@/features/vocabulary/services/vocabulary-sets-service";
import { usePathname, useRouter } from "@/features/web/components/web-router";
import { useLayoutStore } from "@/features/web/layout/layout-store";
import {
  coursesSidebarSections,
  grammarSidebarSections,
  kanjiSidebarSections,
  practiceSidebarSections,
  vocabularySidebarSections,
} from "@/features/web/layout/nav-config";
import { useHotkeys } from "@/features/web/layout/use-hotkeys";
import { cn } from "@/features/web/styles/cn";
import { normalizeStudySearch } from "@/shared/utils/study-search";

type Scope = "all" | "vocabulary" | "grammar" | "kanji" | "pages";
type Result = { key: string; group: Exclude<Scope, "all">; primary: string; secondary: string; meta: string; href: string; jp?: boolean };

const SCOPES: { id: Scope; label: string; placeholder: string }[] = [
  { id: "all", label: "Tất cả", placeholder: "Tìm từ vựng, ngữ pháp, kanji hoặc trang…" },
  { id: "vocabulary", label: "Từ vựng", placeholder: "Tìm từ: chữ Nhật, cách đọc hoặc nghĩa, hoặc tên bộ từ…" },
  { id: "grammar", label: "Ngữ pháp", placeholder: "Tìm mẫu ngữ pháp: 〜ている, nghĩa hoặc cấu trúc…" },
  { id: "kanji", label: "Kanji", placeholder: "Tìm kanji: chữ, âm Hán Việt, nghĩa hoặc cách đọc…" },
  { id: "pages", label: "Trang", placeholder: "Đi tới trang: Flashcard, Luyện nghe, JLPT…" },
];
const GROUP_LABEL: Record<Result["group"], string> = { vocabulary: "Từ vựng", grammar: "Ngữ pháp", kanji: "Kanji", pages: "Trang" };
const PER_GROUP = { all: 4, single: 30 };
const jp = "font-['Noto_Sans_JP',sans-serif]";

const scopeFor = (pathname: string): Scope =>
  pathname.startsWith("/vocabulary") ? "vocabulary" : pathname.startsWith("/grammar") ? "grammar" : pathname.startsWith("/kanji") ? "kanji" : "all";

const grammarLevelName = new Map(grammarLevels.map((level) => [level.id, level.title]));

const PAGES: Result[] = [
  { label: "Từ vựng", sections: vocabularySidebarSections },
  { label: "Ngữ pháp", sections: grammarSidebarSections },
  { label: "Kanji", sections: kanjiSidebarSections },
  { label: "Luyện tập", sections: practiceSidebarSections },
  { label: "Khóa học", sections: coursesSidebarSections },
].flatMap(({ label, sections }) =>
  sections.flatMap((section) =>
    section.items
      .filter((item) => item.href && !item.disabled)
      .map((item) => ({ key: `page-${item.href}`, group: "pages" as const, primary: item.id === "home" ? `Trang chủ ${label}` : item.label, secondary: section.title ?? "", meta: label, href: item.href! })),
  ),
).filter((page, index, list) => list.findIndex((other) => other.href === page.href) === index);

const matches = (keyword: string, ...fields: (string | undefined | null)[]) => fields.some((field) => field && normalizeStudySearch(field).includes(keyword));

export default function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const { commandOpen, setCommandOpen } = useLayoutStore(
    useShallow((state) => ({ commandOpen: state.commandOpen, setCommandOpen: state.setCommandOpen })),
  );
  const [query, setQuery] = React.useState("");
  // null = follow the area being viewed; set once the learner picks a tab.
  const [pickedScope, setPickedScope] = React.useState<Scope | null>(null);
  const scope = pickedScope ?? scopeFor(pathname);
  const [active, setActive] = React.useState(0);
  const setScope = (next: Scope) => {
    setPickedScope(next);
    setActive(0);
  };
  const listRef = React.useRef<HTMLDivElement>(null);

  const sets = useQuery({ queryKey: [...setsKey, "mine"], queryFn: ({ signal }) => listVocabularySets(false, signal), enabled: commandOpen, staleTime: 60_000 });

  useHotkeys("mod+k", (event) => {
    event.preventDefault();
    setCommandOpen(true);
  });

  const close = () => {
    setCommandOpen(false);
    setQuery("");
    setPickedScope(null);
    setActive(0);
  };

  const results = React.useMemo(() => {
    const keyword = normalizeStudySearch(query);
    const limit = scope === "all" ? PER_GROUP.all : PER_GROUP.single;
    const want = (group: Result["group"]) => scope === "all" || scope === group;
    const out: Result[] = [];
    if (!keyword) {
      const here = PAGES.filter((page) => scopeFor(page.href) === scopeFor(pathname) || scope === "pages");
      return (scope === "all" || scope === "pages" ? here : PAGES.filter((page) => scopeFor(page.href) === scope)).slice(0, 8);
    }

    if (want("vocabulary")) {
      const words = flashcardWords
        .filter((word) => matches(keyword, word.japanese, word.reading, word.meaning))
        .slice(0, limit)
        .map<Result>((word) => ({ key: `w-${word.id}`, group: "vocabulary", primary: word.japanese, secondary: `${word.reading} · ${word.meaning}`, meta: word.level, href: "/practice/flashcard", jp: true }));
      const mySets = (sets.data ?? [])
        .filter((set) => matches(keyword, set.title, set.description))
        .slice(0, limit)
        .map<Result>((set) => ({ key: `s-${set.id}`, group: "vocabulary", primary: set.title, secondary: `Bộ từ của bạn · ${set.wordCount} từ`, meta: set.level ?? "", href: `/vocabulary/sets/${set.id}` }));
      out.push(...[...mySets, ...words].slice(0, limit));
    }
    if (want("grammar")) {
      out.push(
        ...grammarPoints
          .filter((point) => matches(keyword, point.title, point.meaning, point.structure))
          .slice(0, limit)
          .map<Result>((point) => ({
            key: `g-${point.id}`,
            group: "grammar",
            primary: point.title,
            secondary: point.meaning,
            meta: `${grammarLevelName.get(point.levelId) ?? point.levelId} · Bài ${point.lesson}`,
            href: `/grammar/${point.levelId}?point=${encodeURIComponent(point.id)}`,
            jp: true,
          })),
      );
    }
    if (want("kanji")) {
      out.push(
        ...allKanji
          .filter(({ row }) => row[0] === query.trim() || matches(keyword, row[6], row[1], row[2], row[3]))
          // Exact glyph or Sino-Vietnamese reading first, then reading prefix, then meaning matches.
          .map((item) => {
            const sino = normalizeStudySearch(item.row[6]).split(/,\s*|、/);
            const rank = item.row[0] === query.trim() || sino.includes(keyword) ? 0 : sino.some((value) => value.startsWith(keyword)) ? 1 : 2;
            return { ...item, rank };
          })
          .sort((a, b) => a.rank - b.rank)
          .slice(0, limit)
          .map<Result>(({ level, row }) => ({
            key: `k-${row[0]}`,
            group: "kanji",
            primary: row[0],
            secondary: `${row[6]} · ${row[1].split(/[,;]/)[0]}`,
            meta: level,
            href: `/kanji/lookup?glyph=${encodeURIComponent(row[0])}`,
            jp: true,
          })),
      );
    }
    if (want("pages")) {
      out.push(...PAGES.filter((page) => matches(keyword, page.primary, page.secondary, page.meta)).slice(0, limit));
    }
    return out;
  }, [query, scope, sets.data, pathname]);

  React.useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (result: Result | undefined) => {
    if (!result) return;
    close();
    router.push(result.href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => Math.min(results.length - 1, value + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => Math.max(0, value - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[active]);
    } else if (event.key === "Tab") {
      event.preventDefault();
      const index = SCOPES.findIndex((item) => item.id === scope);
      setScope(SCOPES[(index + (event.shiftKey ? SCOPES.length - 1 : 1)) % SCOPES.length]!.id);
    }
  };

  const current = SCOPES.find((item) => item.id === scope)!;
  const empty = !normalizeStudySearch(query);

  return (
    <Dialog
      open={commandOpen}
      onClose={close}
      fullWidth
      maxWidth="sm"
      PaperProps={{ className: "app-theme-rose mg-reset rounded-2xl border border-[var(--app-border)] bg-[var(--app-bg)] shadow-none", elevation: 0 }}
    >
      <div onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 border-b border-[var(--app-border)] px-5">
          <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="9" cy="9" r="6" />
            <path d="m14 14 4 4" strokeLinecap="round" />
          </svg>
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            placeholder={current.placeholder}
            aria-label={`Tìm kiếm ${current.label.toLowerCase()}`}
            className="h-14 flex-1 bg-transparent text-[16px] text-slate-950 outline-none placeholder:text-slate-400 dark:text-white"
          />
          <kbd className="text-[11px] text-slate-400">Esc</kbd>
        </div>

        <div role="tablist" aria-label="Phạm vi tìm kiếm" className="flex gap-1 border-b border-[var(--app-border)] px-4 py-2">
          {SCOPES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={scope === item.id}
              onClick={() => setScope(item.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[13px] font-medium transition",
                scope === item.id ? "bg-[var(--app-surface-2)] text-slate-950 dark:text-white" : "text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div ref={listRef} role="listbox" aria-label="Kết quả" className="max-h-[400px] overflow-y-auto px-2 py-2">
          {empty ? <p className="px-3 pb-1 pt-1 text-[12px] font-semibold text-slate-400">{scope === "all" ? "Trang trong khu vực này" : `Trang ${current.label}`}</p> : null}
          {results.length === 0 ? (
            <p className="px-3 py-8 text-center text-[14px] text-slate-500 dark:text-neutral-400">
              Không tìm thấy “{query.trim()}” trong {current.label.toLowerCase()}.
              {scope !== "all" ? (
                <button type="button" onClick={() => setScope("all")} className="ml-1 font-semibold text-[var(--brand-deep)] hover:underline">
                  Tìm trong tất cả
                </button>
              ) : null}
            </p>
          ) : (
            results.map((result, index) => {
              const header = !empty && (index === 0 || results[index - 1]!.group !== result.group);
              return (
                <React.Fragment key={result.key}>
                  {header ? <p className="px-3 pb-1 pt-3 text-[12px] font-semibold text-slate-400 first:pt-1">{GROUP_LABEL[result.group]}</p> : null}
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    data-index={index}
                    onMouseMove={() => setActive(index)}
                    onClick={() => go(result)}
                    className={cn("flex w-full items-center gap-4 rounded-lg px-3 py-2.5 text-left", index === active && "bg-[var(--app-surface-2)]")}
                  >
                    <span className="min-w-0 flex-1">
                      <span lang={result.jp ? "ja" : undefined} className={cn("block truncate text-[15px] font-medium text-slate-950 dark:text-white", result.jp && jp, result.group === "kanji" && "text-[20px]")}>
                        {result.primary}
                      </span>
                      {result.secondary ? <span className="block truncate text-[13px] text-slate-500 dark:text-neutral-400">{result.secondary}</span> : null}
                    </span>
                    <span className="shrink-0 text-[12px] text-slate-400">{result.meta}</span>
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="flex gap-4 border-t border-[var(--app-border)] px-5 py-2.5 text-[11px] text-slate-400">
          <span>↑↓ chọn</span>
          <span>Enter mở</span>
          <span>Tab đổi phạm vi</span>
        </div>
      </div>
    </Dialog>
  );
}
