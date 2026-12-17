import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Dialog from '@mui/material/Dialog';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { findKanji } from '@/features/kanji/data/catalog';
import { getKanjiMap } from '@/features/kanji/services/kanji-tools-service';
import { ToneButton } from '@/features/web/kanji/kanji-learn-ui';
import { useLevelTone, withAlpha } from '@/features/web/kanji/kanji-tones';
import { cn } from '@/features/web/styles/cn';

const jp = "font-['Noto_Sans_JP',sans-serif]";
const listText = (value: string) => value.replaceAll('、', ', ');

function speak(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.rate = 0.85;
  window.speechSynthesis.speak(utterance);
}

/** Full kanji detail in a popup; replaces the old /kanji/character page on web. */
export default function KanjiDetailDialog({ glyph, onClose, onSelect }: { glyph: string; onClose: () => void; onSelect?: (glyph: string) => void }) {
  const found = findKanji(glyph);
  const level = found?.level ?? 'N5';
  const [, meaning = '', on = '', kun = '', strokes = 0, radical = '', sino = ''] = found?.row ?? [];
  const { tone } = useLevelTone(level);
  const [showStrokes, setShowStrokes] = useState(false);
  const map = useQuery({
    queryKey: ['kanji-map', glyph],
    queryFn: ({ signal }) => getKanjiMap(glyph, signal),
    staleTime: 5 * 60_000,
  });
  const related = (map.data?.related ?? []).slice(0, 8);

  const facts = [
    { label: 'Âm On', value: listText(on), jp: true },
    { label: 'Âm Kun', value: listText(kun), jp: true },
    { label: 'Bộ thủ', value: radical, jp: true },
    { label: 'Số nét', value: strokes ? `${strokes} nét` : '', jp: false },
  ].filter((fact) => fact.value);

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { sx: { borderRadius: '24px', backgroundImage: 'none', bgcolor: 'var(--app-surface)' } } }}
    >
      <div className="mg-reset relative p-7">
        <button
          type="button"
          aria-label="Đóng"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-[var(--app-surface-2)]"
        >
          <CloseRoundedIcon fontSize="small" />
        </button>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setShowStrokes(!showStrokes)}
            disabled={!map.data?.strokeOrderGif}
            aria-label={showStrokes ? 'Hiện chữ' : 'Xem thứ tự nét'}
            className="flex h-[96px] w-[96px] shrink-0 items-center justify-center overflow-hidden rounded-[22px]"
            style={{ backgroundColor: tone.soft }}
          >
            {showStrokes && map.data?.strokeOrderGif ? (
              <img src={map.data.strokeOrderGif} alt={`Thứ tự nét của ${glyph}`} className="h-full w-full bg-white object-contain" />
            ) : (
              <span lang="ja" className={`${jp} text-[56px] text-slate-950 dark:text-white`}>
                {glyph}
              </span>
            )}
          </button>
          <div className="min-w-0">
            {found ? (
              <span className="rounded-md px-2 py-0.5 text-[12px] font-bold" style={{ color: tone.deep, backgroundColor: withAlpha(tone.solid, 0.12) }}>
                {level}
              </span>
            ) : null}
            <p className="mt-2 text-[20px] font-bold uppercase tracking-wide" style={{ color: tone.deep }}>
              {listText(sino) || glyph}
            </p>
            <p className="text-[15px] text-slate-700 dark:text-neutral-300">{meaning || 'Chưa có trong danh sách JLPT.'}</p>
          </div>
        </div>

        {facts.length ? (
          <dl className="mt-6 grid grid-cols-2 gap-3">
            {facts.map((fact) => (
              <div key={fact.label} className="rounded-2xl bg-[var(--app-surface-2)] px-4 py-3">
                <dt className="text-[12px] font-medium text-slate-500 dark:text-neutral-400">{fact.label}</dt>
                <dd className={cn('mt-0.5 text-[15px] text-slate-900 dark:text-neutral-100', fact.jp && jp)} lang={fact.jp ? 'ja' : undefined}>
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {map.data?.parts.length ? (
          <p className="mt-4 text-[13px] text-slate-500 dark:text-neutral-400">
            Thành phần:{' '}
            <span lang="ja" className={`${jp} text-slate-800 dark:text-neutral-200`}>
              {map.data.parts.join(' ')}
            </span>
          </p>
        ) : null}

        {related.length ? (
          <div className="mt-4">
            <p className="text-[13px] text-slate-500 dark:text-neutral-400">Chữ liên quan</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {related.map((item) => (
                <button
                  key={item.glyph}
                  type="button"
                  lang="ja"
                  title={findKanji(item.glyph)?.row[1] || undefined}
                  onClick={() => (onSelect ? onSelect(item.glyph) : undefined)}
                  disabled={!onSelect}
                  className={`${jp} h-10 w-10 rounded-lg text-[20px] text-slate-800 transition hover:bg-[var(--app-surface-2)] disabled:hover:bg-transparent dark:text-neutral-200`}
                >
                  {item.glyph}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <ToneButton tone={tone} variant="outline" onClick={() => speak(glyph)} className="flex items-center justify-center gap-1.5 py-2.5 text-[15px]">
            <VolumeUpOutlinedIcon sx={{ fontSize: 18 }} /> Nghe đọc
          </ToneButton>
          <ToneButton tone={tone} href={`/kanji/map?glyph=${encodeURIComponent(glyph)}`} className="py-2.5 text-[15px]">
            Kanji Map
          </ToneButton>
        </div>
        {map.data?.strokeOrderGif ? (
          <p className="mt-3 text-center text-[12px] text-slate-400">Bấm vào ô chữ để xem thứ tự nét</p>
        ) : null}
      </div>
    </Dialog>
  );
}
