import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DrawRoundedIcon from '@mui/icons-material/DrawRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';

import { allKanji, kanjiLevels, type KanjiLevel } from '@/features/kanji/data/catalog';
import WebLink from '@/features/web/components/web-link';
import KanjiDetailDialog from '@/features/web/kanji/kanji-detail-dialog';
import { Panel, ToneBadge, ToneButton } from '@/features/web/kanji/kanji-learn-ui';
import { type LevelTone, useLevelTone, withAlpha } from '@/features/web/kanji/kanji-tones';
import { cn } from '@/features/web/styles/cn';

const pageSize = 24;
const jp = "font-['Noto_Sans_JP',sans-serif]";
const normalize = (text: string) => text.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase().replaceAll('đ', 'd');
const searchable = allKanji.map((item) => ({ ...item, text: normalize([...item.row, item.level].join(' ')) }));
const listText = (value: string) => value.replaceAll('、', ', ');

type KanjiItem = (typeof allKanji)[number];

/** Page numbers with gaps: 1 … 4 5 6 … 12 */
const pageList = (page: number, count: number): (number | 'gap')[] => {
  const pages = new Set([1, count, page - 1, page, page + 1].filter((item) => item >= 1 && item <= count));
  const sorted = [...pages].sort((first, second) => first - second);
  return sorted.flatMap((item, index) => (index > 0 && item - sorted[index - 1]! > 1 ? ['gap' as const, item] : [item]));
};

export default function KanjiBrowser({ level }: { level?: KanjiLevel }) {
  const { tone } = useLevelTone(level ?? 'N5');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { glyph: glyphParam } = useLocalSearchParams<{ glyph?: string }>();
  const [selected, setSelected] = useState<string | undefined>(glyphParam || undefined);
  const term = normalize(search.trim());
  const matches = searchable.filter((item) => (!level || item.level === level) && item.text.includes(term));
  const pageCount = Math.ceil(matches.length / pageSize);
  const results = matches.slice((page - 1) * pageSize, page * pageSize);

  const tabs = [{ label: 'Tất cả', href: '/kanji/lookup', active: !level }].concat(
    kanjiLevels.map((item) => ({ label: item, href: `/kanji/${item.toLowerCase()}`, active: level === item })),
  );

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1320px] flex-col gap-7 pb-10">
      <header className="flex flex-wrap items-center gap-6">
        <ToneBadge tone={tone} className="h-[72px] w-[72px] text-[26px]">
          {level ?? '漢'}
        </ToneBadge>
        <div className="min-w-0 flex-1">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight text-slate-950 dark:text-white">
            {level ? `Hán tự ${level}` : 'Tra cứu Hán tự'}
          </h1>
          <p className="mt-1 text-[16px] text-slate-600 dark:text-neutral-400">
            {level ? `Toàn bộ chữ Hán của cấp độ JLPT ${level}.` : 'Tìm theo chữ Hán, âm Hán Việt, cách đọc hoặc nghĩa.'}
          </p>
        </div>
        <ToneButton tone={tone} variant="outline" href="/kanji/handwriting" className="py-2.5 text-[15px]">
          <DrawRoundedIcon fontSize="small" /> Tra bằng chữ viết tay
        </ToneButton>
      </header>

      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <nav aria-label="Cấp độ" className="flex shrink-0 gap-1 self-start rounded-2xl bg-[var(--app-surface-2)] p-1">
          {tabs.map((tab) => (
            <WebLink
              key={tab.label}
              href={tab.href}
              aria-current={tab.active ? 'page' : undefined}
              className={cn(
                'rounded-xl px-4 py-2 text-[15px] font-semibold transition',
                tab.active
                  ? 'bg-[var(--app-surface)] shadow-[0_4px_14px_-8px_rgba(15,23,42,0.35)]'
                  : 'text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white',
              )}
              style={tab.active ? { color: tone.deep } : undefined}
            >
              {tab.label}
            </WebLink>
          ))}
        </nav>

        <label className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2.5 transition focus-within:shadow-[0_0_0_3px_var(--ring)]" style={{ ['--ring' as string]: withAlpha(tone.solid, 0.18) }}>
          <SearchRoundedIcon className="text-slate-400" />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Tìm chữ Hán, âm Hán Việt, cách đọc hoặc nghĩa"
            aria-label="Tìm chữ Hán"
            className="min-w-0 flex-1 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          {search ? (
            <button type="button" aria-label="Xoá tìm kiếm" onClick={() => setSearch('')} className="text-slate-400 hover:text-slate-700">
              <CloseRoundedIcon fontSize="small" />
            </button>
          ) : null}
          <span className="shrink-0 text-[14px] text-slate-500 tabular-nums dark:text-neutral-400">{matches.length} chữ</span>
        </label>
      </div>

      {results.length > 0 ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {results.map((item) => (
            <li key={`${item.level}/${item.row[0]}`}>
              <KanjiCard item={item} tone={tone} showLevel={!level} onOpen={() => setSelected(item.row[0])} />
            </li>
          ))}
        </ul>
      ) : (
        <Panel className="px-6 py-14 text-center text-[16px] text-slate-600 dark:text-neutral-400">
          Không tìm thấy chữ Hán phù hợp với “{search}”.
        </Panel>
      )}

      {pageCount > 1 ? (
        <nav
          aria-label="Phân trang"
          className="mx-auto mt-2 flex items-center gap-1 rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] p-1.5 shadow-[0_10px_26px_-22px_rgba(15,23,42,0.5)]"
        >
          <PagerButton label="Trang trước" disabled={page === 1} onClick={() => setPage(page - 1)}>
            <ChevronLeftRoundedIcon />
          </PagerButton>
          {pageList(page, pageCount).map((item, index) =>
            item === 'gap' ? (
              <span key={`gap-${index}`} className="w-6 text-center text-[14px] text-slate-400">
                …
              </span>
            ) : (
              <PagerButton
                key={item}
                label={`Trang ${item}`}
                active={item === page}
                tone={tone}
                onClick={() => setPage(item)}
              >
                {item}
              </PagerButton>
            ),
          )}
          <PagerButton label="Trang sau" disabled={page === pageCount} onClick={() => setPage(page + 1)}>
            <ChevronRightRoundedIcon />
          </PagerButton>
        </nav>
      ) : null}

      {selected ? <KanjiDetailDialog glyph={selected} onClose={() => setSelected(undefined)} onSelect={setSelected} /> : null}
    </div>
  );
}

function KanjiCard({ item, tone, showLevel, onOpen }: { item: KanjiItem; tone: LevelTone; showLevel: boolean; onOpen: () => void }) {
  const [glyph, meaning, , , strokes, , sino] = item.row;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex h-full w-full flex-col items-center rounded-[20px] border border-[var(--app-border)] bg-[var(--app-surface)] px-3 pb-4 pt-5 text-center transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-26px_rgba(15,23,42,0.55)] focus-visible:outline-none focus-visible:ring-2"
      style={{ ['--tw-ring-color' as string]: tone.solid }}
    >
      <span
        lang="ja"
        className={`${jp} flex h-[72px] w-[72px] items-center justify-center rounded-2xl text-[40px] text-slate-950 transition-colors duration-200 dark:text-white`}
        style={{ backgroundColor: withAlpha(tone.solid, 0.08) }}
      >
        {glyph}
      </span>
      <span className="mt-3 line-clamp-1 text-[14px] font-bold uppercase tracking-wide" style={{ color: tone.deep }} title={listText(sino)}>
        {listText(sino) || '—'}
      </span>
      <span className="mt-0.5 line-clamp-1 text-[14px] text-slate-600 dark:text-neutral-400" title={meaning}>
        {meaning}
      </span>
      <span className="mt-2 text-[12px] text-slate-400 dark:text-neutral-500">
        {showLevel ? `${item.level} · ` : ''}
        {strokes} nét
      </span>
    </button>
  );
}

function PagerButton({
  children,
  label,
  onClick,
  disabled,
  active,
  tone,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  tone?: LevelTone;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 text-[14px] font-semibold tabular-nums transition duration-150 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent',
        !active && 'text-slate-500 hover:bg-[var(--app-surface-2)] hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white',
      )}
      style={active && tone ? { backgroundColor: withAlpha(tone.solid, 0.14), color: tone.deep } : undefined}
    >
      {children}
    </button>
  );
}
