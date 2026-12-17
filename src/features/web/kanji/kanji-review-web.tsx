import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Head from 'expo-router/head';
import { useEffect, useState } from 'react';

import { kanjiLevels, type KanjiLevel } from '@/features/kanji/data/catalog';
import KanjiDetailDialog from '@/features/web/kanji/kanji-detail-dialog';
import { getStage, type KanjiInfo, kanjiInfo, kanjiRoadmap, levelKanji } from '@/features/web/kanji/kanji-learning';
import { useKanjiProgressStore } from '@/features/web/kanji/kanji-progress-store';
import { type LevelTone, useLevelTone, withAlpha } from '@/features/web/kanji/kanji-tones';
import { cn } from '@/features/web/styles/cn';

const jp = "font-['Noto_Sans_JP',sans-serif]";
const RANDOM_SIZE = 20;

type Source = 'stage' | 'random' | 'again';
type Mode = 'kanji' | 'meaning';
type Result = 'known' | 'again';

const shuffle = <T,>(items: T[]) => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap]!, copy[index]!];
  }
  return copy;
};

function speak(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.rate = 0.85;
  window.speechSynthesis.speak(utterance);
}

export default function KanjiReviewWeb() {
  const [level, setLevel] = useState<KanjiLevel>('N5');
  const [source, setSource] = useState<Source>('stage');
  const [stage, setStage] = useState(1);
  const [mode, setMode] = useState<Mode>('kanji');
  const [custom, setCustom] = useState<string[] | null>(null);
  const [round, setRound] = useState(0);
  const reviewAgain = useKanjiProgressStore((state) => state.reviewAgain);
  const { tone } = useLevelTone(level);

  const levelData = kanjiRoadmap.find((item) => item.level === level)!;
  const stageCount = levelData.days.length;

  const buildDeck = (): KanjiInfo[] => {
    if (custom) return custom.map((glyph) => kanjiInfo(glyph)).filter((item): item is NonNullable<typeof item> => Boolean(item));
    if (source === 'again') return reviewAgain.map((glyph) => kanjiInfo(glyph)).filter((item): item is NonNullable<typeof item> => Boolean(item));
    if (source === 'random') return shuffle(levelKanji(level)).slice(0, RANDOM_SIZE);
    return getStage(levelData.id, stage)?.kanji ?? [];
  };

  const reset = (apply: () => void) => {
    apply();
    setCustom(null);
    setRound((value) => value + 1);
  };

  const label =
    custom ? `Ôn lại ${custom.length} chữ chưa nhớ` : source === 'again' ? 'Chữ cần ôn lại' : source === 'random' ? `${RANDOM_SIZE} chữ ngẫu nhiên ${level}` : `${level} · Chặng ${stage}`;

  return (
    <>
      <Head><title>Hán tự | Ôn tập</title></Head>
      <div className="mg-reset mx-auto flex w-full max-w-[1180px] flex-col pb-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--app-border)] pb-5">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Ôn Hán tự</h1>
            <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">Nhớ nghĩa và âm đọc trước khi lật thẻ.</p>
          </div>
          <nav aria-label="Cấp độ" className="flex gap-1">
            {kanjiLevels.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === level}
                onClick={() =>
                  reset(() => {
                    setLevel(item);
                    setStage(1);
                    if (source === 'again') setSource('stage');
                  })
                }
                className={cn(
                  'rounded-lg px-3 py-1.5 text-[14px] font-semibold transition',
                  item === level ? 'bg-[var(--app-surface-2)]' : 'text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white',
                )}
                style={item === level ? { color: tone.deep } : undefined}
              >
                {item}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-[var(--app-border)] py-3 text-[14px]">
          <div className="flex items-center gap-1" role="group" aria-label="Nguồn thẻ">
            {(
              [
                { id: 'stage', label: 'Theo chặng' },
                { id: 'random', label: 'Ngẫu nhiên' },
                { id: 'again', label: `Cần ôn lại${reviewAgain.length ? ` (${reviewAgain.length})` : ''}` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={!custom && source === item.id}
                onClick={() => reset(() => setSource(item.id))}
                className={cn(
                  'rounded-md px-2.5 py-1 font-medium transition',
                  !custom && source === item.id ? 'text-slate-950 underline decoration-2 underline-offset-[6px] dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white',
                )}
                style={!custom && source === item.id ? { textDecorationColor: tone.solid } : undefined}
              >
                {item.label}
              </button>
            ))}
          </div>

          {source === 'stage' && !custom ? (
            <label className="flex items-center gap-2 text-slate-500 dark:text-neutral-400">
              Chặng
              <select
                value={stage}
                onChange={(event) => reset(() => setStage(Number(event.target.value)))}
                className="rounded-md border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-1 text-slate-900 dark:text-white"
              >
                {Array.from({ length: stageCount }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    {index + 1}
                  </option>
                ))}
              </select>
              <span className="text-slate-400">/ {stageCount}</span>
            </label>
          ) : null}

          <label className="ml-auto flex items-center gap-2 text-slate-500 dark:text-neutral-400">
            Mặt trước
            <select
              value={mode}
              onChange={(event) => reset(() => setMode(event.target.value as Mode))}
              className="rounded-md border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-1 text-slate-900 dark:text-white"
            >
              <option value="kanji">Chữ Hán</option>
              <option value="meaning">Nghĩa</option>
            </select>
          </label>
        </div>

        <Session
          key={`${round}-${level}-${source}-${stage}-${mode}`}
          deck={buildDeck()}
          label={label}
          mode={mode}
          tone={tone}
          onRetry={(glyphs) => {
            setCustom(glyphs);
            setRound((value) => value + 1);
          }}
          onRestart={() => setRound((value) => value + 1)}
          {...(source === 'stage' && !custom && stage < stageCount
            ? { onNext: () => reset(() => setStage(stage + 1)) }
            : {})}
          emptyHint={source === 'again' ? 'Chưa có chữ nào cần ôn lại. Chữ bạn đánh dấu “Chưa nhớ” sẽ xuất hiện ở đây.' : 'Không có thẻ nào.'}
        />
      </div>
    </>
  );
}

type SessionProps = {
  deck: KanjiInfo[];
  label: string;
  mode: Mode;
  tone: LevelTone;
  emptyHint: string;
  onRetry: (glyphs: string[]) => void;
  onRestart: () => void;
  onNext?: () => void;
};

function Session({ deck, label, mode, tone, emptyHint, onRetry, onRestart, onNext }: SessionProps) {
  const [cards] = useState(deck);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [open, setOpen] = useState<string>();
  const [results, setResults] = useState<Record<string, Result>>({});
  const markReview = useKanjiProgressStore((state) => state.markReview);
  const card = cards[index];
  const done = index >= cards.length;

  const rate = (result: Result) => {
    if (!card) return;
    setResults((current) => ({ ...current, [card.glyph]: result }));
    markReview(card.glyph, result === 'known');
    setIndex(index + 1);
    setRevealed(false);
  };
  const back = () => {
    if (index === 0) return;
    setIndex(index - 1);
    setRevealed(true);
  };
  const forward = () => {
    if (index >= cards.length - 1) return;
    setIndex(index + 1);
    setRevealed(false);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (open || (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))) return;
      if (done || !card) return;
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        setRevealed((value) => !value);
      } else if (revealed && event.key === '1') rate('again');
      else if (revealed && event.key === '2') rate('known');
      else if (event.key === 'ArrowLeft') back();
      else if (event.key === 'ArrowRight') forward();
      else if (event.key.toLowerCase() === 'p') speak(card.glyph);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!cards.length) {
    return <p className="py-24 text-center text-[15px] text-slate-500 dark:text-neutral-400">{emptyHint}</p>;
  }

  const known = Object.values(results).filter((value) => value === 'known').length;
  const missed = cards.filter((item) => results[item.glyph] === 'again').map((item) => item.glyph);

  return (
    <div className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section aria-live="polite" className="min-w-0">
        <div className="mb-3 flex items-center justify-between text-[13px] text-slate-500 dark:text-neutral-400">
          <span>{label}</span>
          <span className="tabular-nums">
            {Math.min(index + 1, cards.length)} / {cards.length}
          </span>
        </div>
        <div className="mb-6 h-1 overflow-hidden rounded-full bg-[var(--app-surface-2)]">
          <div className="h-full transition-[width] duration-300" style={{ width: `${(index / cards.length) * 100}%`, backgroundColor: tone.solid }} />
        </div>

        {done ? (
          <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-8 py-12 text-center">
            <p className="text-[15px] text-slate-500 dark:text-neutral-400">Hoàn thành lượt ôn</p>
            <p className="mt-2 text-[44px] font-bold tabular-nums text-slate-950 dark:text-white">
              {known}
              <span className="text-slate-300 dark:text-neutral-600"> / {cards.length}</span>
            </p>
            <p className="text-[15px] text-slate-600 dark:text-neutral-400">chữ đã nhớ</p>
            {missed.length ? (
              <p lang="ja" className={`${jp} mt-6 text-[26px] tracking-[0.3em] text-slate-800 dark:text-neutral-200`}>
                {missed.join('')}
              </p>
            ) : null}
            <div className="mt-8 flex flex-wrap justify-center gap-3 text-[14px] font-semibold">
              {missed.length ? (
                <button type="button" onClick={() => onRetry(missed)} className="rounded-lg px-4 py-2.5 text-white" style={{ backgroundColor: tone.solid }}>
                  Ôn lại {missed.length} chữ chưa nhớ
                </button>
              ) : null}
              <button type="button" onClick={onRestart} className="rounded-lg border border-[var(--app-border)] px-4 py-2.5 text-slate-800 hover:bg-[var(--app-surface-2)] dark:text-neutral-100">
                Làm lại lượt này
              </button>
              {onNext ? (
                <button type="button" onClick={onNext} className="rounded-lg border border-[var(--app-border)] px-4 py-2.5 text-slate-800 hover:bg-[var(--app-surface-2)] dark:text-neutral-100">
                  Chặng tiếp theo →
                </button>
              ) : null}
            </div>
          </div>
        ) : card ? (
          <>
            <button
              type="button"
              onClick={() => setRevealed(!revealed)}
              aria-label={revealed ? 'Úp thẻ' : 'Lật thẻ'}
              className="flex min-h-[360px] w-full flex-col items-center justify-center rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-8 py-10 text-center transition hover:border-slate-300 dark:hover:border-neutral-600"
            >
              {mode === 'kanji' || revealed ? (
                <span lang="ja" className={`${jp} leading-none text-slate-950 dark:text-white`} style={{ fontSize: revealed ? 88 : 128 }}>
                  {card.glyph}
                </span>
              ) : (
                <span className="max-w-[420px] text-[26px] font-semibold text-slate-900 dark:text-white">{card.meaning}</span>
              )}

              {revealed ? (
                <div className="mt-6 w-full max-w-[420px]">
                  <p className="text-[18px] font-semibold uppercase tracking-wide" style={{ color: tone.deep }}>
                    {card.sino || '—'}
                  </p>
                  <p className="mt-1 text-[16px] text-slate-700 dark:text-neutral-300">{card.meaning}</p>
                  <dl className="mt-5 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)] text-left text-[14px]">
                    {[
                      { label: 'Âm On', value: card.on },
                      { label: 'Âm Kun', value: card.kun },
                      { label: 'Số nét', value: String(card.strokes) },
                    ]
                      .filter((row) => row.value)
                      .map((row) => (
                        <div key={row.label} className="flex gap-4 py-2">
                          <dt className="w-20 shrink-0 text-slate-500 dark:text-neutral-400">{row.label}</dt>
                          <dd lang="ja" className={`${jp} text-slate-900 dark:text-neutral-100`}>
                            {row.value}
                          </dd>
                        </div>
                      ))}
                  </dl>
                </div>
              ) : null}
            </button>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={back}
                disabled={index === 0}
                className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-500 hover:text-slate-900 disabled:opacity-30 dark:text-neutral-400 dark:hover:text-white"
              >
                ← Thẻ trước
              </button>
              <button
                type="button"
                onClick={forward}
                disabled={index >= cards.length - 1}
                className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-500 hover:text-slate-900 disabled:opacity-30 dark:text-neutral-400 dark:hover:text-white"
              >
                Thẻ sau →
              </button>
              <button
                type="button"
                onClick={() => speak(card.glyph)}
                aria-label="Nghe cách đọc"
                className="flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white"
              >
                <VolumeUpOutlinedIcon fontSize="small" /> Nghe
              </button>
              <div className="ml-auto flex gap-3">
                {revealed ? (
                  <>
                    <button
                      type="button"
                      onClick={() => rate('again')}
                      className="h-10 min-w-[112px] rounded-lg px-4 text-[14px] font-semibold text-slate-600 transition hover:bg-[var(--app-surface-2)] hover:text-slate-950 dark:text-neutral-300 dark:hover:text-white"
                    >
                      Chưa nhớ
                    </button>
                    <button
                      type="button"
                      onClick={() => rate('known')}
                      className="h-10 min-w-[112px] rounded-lg px-4 text-[14px] font-semibold text-white transition hover:opacity-90"
                      style={{ backgroundColor: tone.solid }}
                    >
                      Đã nhớ
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="h-10 min-w-[112px] rounded-lg px-4 text-[14px] font-semibold text-white transition hover:opacity-90"
                    style={{ backgroundColor: tone.solid }}
                  >
                    Lật thẻ
                  </button>
                )}
              </div>
            </div>
          </>
        ) : null}
      </section>

      <aside className="lg:border-l lg:border-[var(--app-border)] lg:pl-8">
        <h2 className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Trong lượt này</h2>
        <p className="mt-1 text-[13px] text-slate-400">
          Nhớ {known} · Chưa nhớ {missed.length} · Còn {Math.max(0, cards.length - index)}
        </p>
        <ul className="mt-4 grid grid-cols-5 gap-1">
          {cards.map((item, itemIndex) => {
            const result = results[item.glyph];
            const current = itemIndex === index && !done;
            return (
              <li key={`${item.glyph}-${itemIndex}`}>
                <span
                  lang="ja"
                  title={`${item.sino} · ${item.shortMeaning}`}
                  className={cn(
                    `${jp} relative flex h-11 items-center justify-center rounded-lg text-[20px]`,
                    current ? 'bg-[var(--app-surface-2)] text-slate-950 dark:text-white' : 'text-slate-700 dark:text-neutral-300',
                    !result && !current && 'opacity-40',
                  )}
                  style={current ? { boxShadow: `inset 0 0 0 1px ${withAlpha(tone.solid, 0.5)}` } : undefined}
                >
                  {item.glyph}
                  {result ? (
                    <span
                      aria-label={result === 'known' ? 'đã nhớ' : 'chưa nhớ'}
                      className="absolute bottom-1 h-1 w-1 rounded-full"
                      style={{ backgroundColor: result === 'known' ? '#2E7D4F' : '#B23A3A' }}
                    />
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 space-y-1.5 text-[12px] text-slate-400">
          <p>
            <kbd className="font-semibold text-slate-500">Space</kbd> lật thẻ · <kbd className="font-semibold text-slate-500">1</kbd> chưa nhớ ·{' '}
            <kbd className="font-semibold text-slate-500">2</kbd> đã nhớ
          </p>
          <p>
            <kbd className="font-semibold text-slate-500">← →</kbd> thẻ trước / sau · <kbd className="font-semibold text-slate-500">P</kbd> nghe
          </p>
        </div>

        {card && !done ? (
          <button type="button" onClick={() => setOpen(card.glyph)} className="mt-6 inline-block text-[13px] font-semibold underline-offset-4 hover:underline" style={{ color: tone.deep }}>
            Xem chi tiết chữ {card.glyph} →
          </button>
        ) : null}
      </aside>
      {open ? <KanjiDetailDialog glyph={open} onClose={() => setOpen(undefined)} onSelect={setOpen} /> : null}
    </div>
  );
}
