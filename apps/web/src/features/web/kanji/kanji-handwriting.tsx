import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DrawRoundedIcon from '@mui/icons-material/DrawRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import { useMutation } from '@tanstack/react-query';
import { type PointerEvent, type ReactNode, useRef, useState } from 'react';

import { findKanji } from '@/features/kanji/data/catalog';
import { recognizeKanji, type Point } from '@/features/kanji/services/kanji-tools-service';
import KanjiDetailDialog from '@/features/web/kanji/kanji-detail-dialog';
import { Panel, ToneBadge, ToneButton } from '@/features/web/kanji/kanji-learn-ui';
import { useLevelTone, withAlpha } from '@/features/web/kanji/kanji-tones';

const size = 300;
const jp = "font-['Noto_Sans_JP',sans-serif]";
const listText = (value: string) => value.replaceAll('、', ', ');

function pointFor(event: PointerEvent<SVGSVGElement>): Point {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  const scale = (value: number, extent: number) => Math.round(Math.max(0, Math.min(size, value * size / extent)));
  return { x: scale(event.clientX - left, width), y: scale(event.clientY - top, height) };
}

function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3 text-[15px] font-semibold text-slate-700 transition hover:bg-[var(--app-surface-2)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[var(--app-surface)] dark:text-neutral-200"
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
    </button>
  );
}

export default function KanjiHandwriting() {
  const { tone, isDark } = useLevelTone('N5');
  const gesture = useRef<{ pointerId: number; stroke: Point[] } | null>(null);
  const [open, setOpen] = useState<string>();
  const [current, setCurrent] = useState<Point[]>([]);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const search = useMutation({ mutationFn: recognizeKanji });

  function begin(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || gesture.current || search.isPending || strokes.length >= 40) return;
    const stroke = [pointFor(event)];
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { pointerId: event.pointerId, stroke };
    search.reset();
    setCurrent(stroke);
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId || active.stroke.length >= 128) return;
    const next = pointFor(event);
    const last = active.stroke[active.stroke.length - 1];
    if (Math.hypot(last.x - next.x, last.y - next.y) < 3) return;
    active.stroke = [...active.stroke, next];
    setCurrent(active.stroke);
  }

  function finish(event: PointerEvent<SVGSVGElement>, save: boolean) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    gesture.current = null;
    setCurrent([]);
    if (save) setStrokes((previous) => [...previous, active.stroke]);
  }

  const editing = current.length > 0 || search.isPending;
  const ink = isDark ? '#F2F2F2' : '#1C1F26';
  const guide = isDark ? 'rgba(255,255,255,0.12)' : withAlpha(tone.solid, 0.22);

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1320px] flex-col gap-7 pb-10">
      <header className="flex flex-wrap items-center gap-6">
        <ToneBadge tone={tone} className="h-[72px] w-[72px]">
          <DrawRoundedIcon sx={{ fontSize: 32 }} />
        </ToneBadge>
        <div className="min-w-0 flex-1">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight text-slate-950 dark:text-white">Tra chữ viết tay</h1>
          <p className="mt-1 text-[16px] text-slate-600 dark:text-neutral-400">
            Viết một chữ Hán bằng chuột, bút hoặc ngón tay, rồi bấm Nhận diện.
          </p>
        </div>
        <ToneButton tone={tone} variant="outline" href="/kanji/lookup" className="py-2.5 text-[15px]">
          <GridViewRoundedIcon fontSize="small" /> Danh sách Hán tự
        </ToneButton>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <Panel className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="relative">
            <svg
              viewBox="0 0 300 300"
              aria-label="Vùng viết chữ Hán"
              className="block aspect-square w-full cursor-crosshair touch-none rounded-[20px]"
              style={{ backgroundColor: isDark ? '#2a2a2a' : withAlpha(tone.soft, 0.55), color: ink }}
              onPointerDown={begin}
              onPointerMove={move}
              onPointerUp={(event) => finish(event, true)}
              onPointerCancel={(event) => finish(event, false)}
              onLostPointerCapture={(event) => finish(event, false)}
            >
              <rect x="12" y="12" width="276" height="276" rx="10" fill="none" stroke={guide} strokeWidth="1.5" />
              <path d="M150 12V288 M12 150H288" stroke={guide} strokeDasharray="6 6" />
              <path d="M12 12L288 288 M288 12L12 288" stroke={guide} strokeOpacity="0.5" strokeDasharray="3 7" />
              {[...strokes, current].filter((stroke) => stroke.length > 0).map((stroke, index) =>
                stroke.length === 1 ? (
                  <circle key={index} cx={stroke[0].x} cy={stroke[0].y} r={3.5} fill="currentColor" />
                ) : (
                  <polyline
                    key={index}
                    points={stroke.map(({ x, y }) => `${x},${y}`).join(' ')}
                    stroke="currentColor"
                    strokeWidth={6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ),
              )}
            </svg>
            {strokes.length === 0 && current.length === 0 ? (
              <span className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-[14px] font-medium text-slate-400 dark:text-neutral-500">
                Viết chữ vào đây
              </span>
            ) : (
              <span
                className="pointer-events-none absolute left-4 top-4 rounded-full px-3 py-1 text-[13px] font-semibold tabular-nums"
                style={{ color: tone.deep, backgroundColor: isDark ? withAlpha(tone.solid, 0.2) : '#ffffffd9' }}
              >
                {strokes.length} nét
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <IconAction
              label="Hoàn tác"
              disabled={editing || !strokes.length}
              onClick={() => {
                search.reset();
                setStrokes(strokes.slice(0, -1));
              }}
            >
              <UndoRoundedIcon fontSize="small" />
            </IconAction>
            <IconAction
              label="Xoá hết"
              disabled={editing || !strokes.length}
              onClick={() => {
                search.reset();
                setStrokes([]);
              }}
            >
              <DeleteOutlineRoundedIcon fontSize="small" />
            </IconAction>
            <ToneButton
              tone={tone}
              disabled={editing || !strokes.length}
              onClick={() => search.mutate(strokes)}
              className="ml-auto flex-1 py-3 text-[16px] sm:flex-none sm:px-8"
            >
              <SearchRoundedIcon fontSize="small" /> {search.isPending ? 'Đang nhận diện…' : 'Nhận diện'}
            </ToneButton>
          </div>
        </Panel>

        <Panel className="flex min-h-[320px] flex-col p-6">
          <h2 className="text-[20px] font-bold text-slate-950 dark:text-white">Kết quả</h2>

          {search.isError ? (
            <div
              role="alert"
              className="mt-4 flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px]"
              style={{ color: '#B23A3A', backgroundColor: isDark ? 'rgba(178,58,58,0.16)' : '#FBEAEA' }}
            >
              <ErrorOutlineRoundedIcon fontSize="small" /> Dịch vụ nhận diện chưa phản hồi. Vui lòng thử lại.
            </div>
          ) : null}

          {search.isPending ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" aria-busy="true">
              {Array.from({ length: 8 }, (_, index) => (
                <span key={index} className="h-[132px] animate-pulse rounded-2xl bg-[var(--app-surface-2)]" />
              ))}
            </div>
          ) : search.isSuccess && search.data.length > 0 ? (
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {search.data.map((glyph, index) => {
                const found = findKanji(glyph);
                const [, meaning = '', , , , , sino = ''] = found?.row ?? [];
                return (
                  <li key={glyph} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => setOpen(glyph)}
                      className="flex h-full w-full min-w-0 flex-col items-center rounded-2xl border border-[var(--app-border)] px-3 py-4 text-center transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-24px_rgba(15,23,42,0.55)]"
                      style={index === 0 ? { borderColor: withAlpha(tone.solid, 0.45), backgroundColor: isDark ? withAlpha(tone.solid, 0.1) : withAlpha(tone.soft, 0.5) } : undefined}
                    >
                      <span lang="ja" className={`${jp} text-[44px] leading-tight text-slate-950 dark:text-white`}>
                        {glyph}
                      </span>
                      <span className="mt-1 w-full truncate text-[13px] font-bold uppercase tracking-wide" style={{ color: tone.deep }}>
                        {sino ? listText(sino) : found ? found.level : 'Ngoài JLPT'}
                      </span>
                      {meaning ? (
                        <span className="w-full truncate text-[13px] text-slate-500 dark:text-neutral-400" title={meaning}>
                          {meaning}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
              <span
                lang="ja"
                className={`${jp} flex h-20 w-20 items-center justify-center rounded-3xl text-[40px]`}
                style={{ color: withAlpha(tone.solid, 0.55), backgroundColor: withAlpha(tone.solid, 0.08) }}
              >
                字
              </span>
              <p className="max-w-[300px] text-[15px] text-slate-500 dark:text-neutral-400">
                {search.isSuccess
                  ? 'Chưa nhận diện được chữ. Hãy viết rõ hơn hoặc theo đúng thứ tự nét rồi thử lại.'
                  : 'Các chữ gợi ý sẽ hiện ở đây. Bấm vào một chữ để xem chi tiết.'}
              </p>
            </div>
          )}
        </Panel>
      </div>
      {open ? <KanjiDetailDialog glyph={open} onClose={() => setOpen(undefined)} onSelect={setOpen} /> : null}
    </div>
  );
}
