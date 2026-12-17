import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { type FormEvent, useState } from 'react';

import { findKanji } from '@/features/kanji/data/catalog';
import { getKanjiMap, type KanjiMap } from '@/features/kanji/services/kanji-tools-service';
import { type LevelTone, useLevelTone } from '@/features/web/kanji/kanji-tones';
import { cn } from '@/features/web/styles/cn';

const jp = "font-['Noto_Sans_JP',sans-serif]";
const singleKanji = (input: string) => /^\p{Script=Han}$/u.test(input.trim());
const listText = (value: string) => value.replaceAll('、', ', ');
const sinoOf = (glyph: string) => listText(findKanji(glyph)?.row[6] ?? '').split(',')[0]?.trim() ?? '';

export default function KanjiMapExplorer() {
  const { glyph } = useLocalSearchParams<{ glyph?: string }>();
  const initial = glyph && singleKanji(glyph) ? glyph.trim() : '学';
  return (
    <>
      <Head><title>Hán tự | Kanji Map</title></Head>
      <MapContent key={initial} initial={initial} />
    </>
  );
}

function MapContent({ initial }: { initial: string }) {
  const [glyph, setGlyph] = useState(initial);
  const [input, setInput] = useState(initial);
  const [showStrokes, setShowStrokes] = useState(false);
  const info = findKanji(glyph);
  const { tone, isDark } = useLevelTone(info?.level ?? 'N5');
  const query = useQuery({
    queryKey: ['kanji-map', glyph],
    queryFn: ({ signal }) => getKanjiMap(glyph, signal),
    staleTime: 86_400_000,
  });

  const select = (value: string) => {
    setGlyph(value);
    setInput(value);
    setShowStrokes(false);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (singleKanji(input)) select(input.trim());
  };

  const [, meaning, on, kun, strokes, radical, sino] = info?.row ?? [];
  const rows = [
    { label: 'Âm On', value: on ? listText(on) : '' },
    { label: 'Âm Kun', value: kun ? listText(kun) : '' },
    { label: 'Bộ thủ', value: query.data?.radical ?? radical ?? '' },
    { label: 'Thành phần', value: query.data?.parts.join('  ') ?? '' },
    { label: 'Số nét', value: strokes ? String(strokes) : '' },
  ].filter((row) => row.value);

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1180px] flex-col pb-12 lg:h-[calc(100dvh-4rem)] lg:overflow-hidden lg:pb-0">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--app-border)] pb-5">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Kanji Map</h1>
          <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">Các chữ cùng bộ thủ hoặc có chung thành phần.</p>
        </div>
        <form onSubmit={submit} className="flex items-center gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            aria-label="Nhập một chữ Hán"
            placeholder="Nhập một chữ"
            lang="ja"
            maxLength={2}
            className={`${jp} w-[140px] rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-[16px] text-slate-900 outline-none placeholder:font-sans placeholder:text-[14px] placeholder:text-slate-400 focus:border-slate-400 dark:text-white`}
          />
          <button
            type="submit"
            disabled={!singleKanji(input) || input.trim() === glyph}
            className="rounded-lg border border-[var(--app-border)] px-4 py-2 text-[14px] font-semibold text-slate-800 transition hover:bg-[var(--app-surface-2)] disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-100"
          >
            Xem
          </button>
        </form>
      </div>

      <div className="grid gap-10 pt-8 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label={`Bản đồ chữ ${glyph}`} className="min-w-0 lg:self-start">
          {query.isPending ? (
            <p className="py-24 text-center text-[14px] text-slate-400">Đang tải…</p>
          ) : query.isError ? (
            <p className="py-24 text-center text-[14px] text-slate-500">
              Không tải được bản đồ.{' '}
              <button type="button" onClick={() => void query.refetch()} className="font-semibold underline underline-offset-4">
                Thử lại
              </button>
            </p>
          ) : (
            <>
              <KanjiGraph map={query.data} tone={tone} isDark={isDark} onSelect={select} />
              <p className="mt-3 flex justify-center gap-6 text-[12px] text-slate-500 dark:text-neutral-400">
                <span className="flex items-center gap-2">
                  <span className="h-px w-5" style={{ backgroundColor: tone.solid }} /> cùng bộ thủ
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-5 border-t border-dashed border-slate-400" /> chung thành phần
                </span>
              </p>
            </>
          )}
        </section>

        <aside className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:border-l lg:border-[var(--app-border)] lg:pb-8 lg:pl-10 lg:pr-2 [scrollbar-width:thin]">
          <div className="flex items-baseline gap-4">
            <span lang="ja" className={`${jp} text-[88px] leading-none text-slate-950 dark:text-white`}>
              {glyph}
            </span>
            {info ? <span className="text-[13px] font-semibold text-slate-400">{info.level}</span> : null}
          </div>
          <p className="mt-4 text-[17px] font-semibold uppercase tracking-wide" style={{ color: tone.deep }}>
            {sino ? listText(sino) : '—'}
          </p>
          <p className="mt-1 text-[15px] leading-relaxed text-slate-700 dark:text-neutral-300">{meaning ?? 'Chữ ngoài danh sách JLPT.'}</p>

          {rows.length ? (
            <dl className="mt-6 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)] text-[14px]">
              {rows.map((row) => (
                <div key={row.label} className="flex gap-4 py-2.5">
                  <dt className="w-24 shrink-0 text-slate-500 dark:text-neutral-400">{row.label}</dt>
                  <dd lang="ja" className={`${jp} text-slate-900 dark:text-neutral-100`}>
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}

          {showStrokes && query.data?.strokeOrderGif ? (
            <img src={query.data.strokeOrderGif} alt={`Thứ tự nét của ${glyph}`} className="mt-5 h-40 w-40 rounded-lg border border-[var(--app-border)] bg-white object-contain" />
          ) : null}

          <div className="mt-5 flex gap-5 text-[14px] font-semibold">
            {query.data?.strokeOrderGif ? (
              <button type="button" onClick={() => setShowStrokes(!showStrokes)} className="underline-offset-4 hover:underline" style={{ color: tone.deep }}>
                {showStrokes ? 'Ẩn thứ tự nét' : 'Thứ tự nét'}
              </button>
            ) : null}
          </div>

          {query.data?.related.length ? (
            <div className="mt-10">
              <h2 className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Chữ liên quan · {query.data.related.length}</h2>
              <ul className="mt-3 flex flex-wrap gap-x-1 gap-y-2">
                {query.data.related.map((item) => (
                  <li key={item.glyph}>
                    <button
                      type="button"
                      onClick={() => select(item.glyph)}
                      title={[sinoOf(item.glyph), item.sameRadical ? 'cùng bộ thủ' : `chung ${item.sharedParts.join(' ')}`].filter(Boolean).join(' · ')}
                      lang="ja"
                      className={`${jp} flex h-11 w-11 items-center justify-center rounded-lg text-[22px] text-slate-800 transition hover:bg-[var(--app-surface-2)] dark:text-neutral-200`}
                    >
                      {item.glyph}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function KanjiGraph({ map, tone, isDark, onSelect }: { map: KanjiMap; tone: LevelTone; isDark: boolean; onSelect: (glyph: string) => void }) {
  const nodes = map.related.slice(0, 10);
  const center = 240;
  const radius = 165;
  const muted = isDark ? '#5a5a5a' : '#c7c7c7';
  const ink = isDark ? '#ececec' : '#1c1f26';

  if (!nodes.length) {
    return <p className="py-24 text-center text-[14px] text-slate-500">Chưa có chữ liên quan với {map.glyph}.</p>;
  }

  const positions = nodes.map((item, index) => {
    const angle = (index * 2 * Math.PI) / nodes.length - Math.PI / 2;
    return { item, x: center + Math.cos(angle) * radius, y: center + Math.sin(angle) * radius };
  });

  return (
    <svg viewBox="0 0 480 480" className="mx-auto block w-full max-w-[520px]" role="img" aria-label={`Bản đồ chữ ${map.glyph}`}>
      {positions.map(({ item, x, y }) => (
        <line
          key={`edge-${item.glyph}`}
          x1={center}
          y1={center}
          x2={x}
          y2={y}
          stroke={item.sameRadical ? tone.solid : muted}
          strokeWidth={1}
          strokeDasharray={item.sameRadical ? undefined : '4 4'}
        />
      ))}
      {positions.map(({ item, x, y }) => (
        <g
          key={item.glyph}
          role="button"
          tabIndex={0}
          aria-label={`Mở bản đồ chữ ${item.glyph}`}
          onClick={() => onSelect(item.glyph)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') onSelect(item.glyph);
          }}
          className="group cursor-pointer outline-none"
        >
          <title>{sinoOf(item.glyph) || item.glyph}</title>
          <circle
            cx={x}
            cy={y}
            r={28}
            fill={isDark ? '#262626' : '#ffffff'}
            stroke={muted}
            strokeWidth={1}
            className="transition-colors group-hover:stroke-[var(--node-hover)] group-focus-visible:stroke-[var(--node-hover)]"
            style={{ ['--node-hover' as string]: tone.solid }}
          />
          <text x={x} y={y + 9} textAnchor="middle" fontSize={26} fill={ink} className={cn(jp, 'pointer-events-none')}>
            {item.glyph}
          </text>
        </g>
      ))}
      <circle cx={center} cy={center} r={52} fill={isDark ? '#262626' : '#ffffff'} stroke={tone.solid} strokeWidth={1.5} />
      <text x={center} y={center + 19} textAnchor="middle" fontSize={54} fill={tone.deep} className={jp}>
        {map.glyph}
      </text>
    </svg>
  );
}
