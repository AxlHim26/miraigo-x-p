import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { flashcardWords } from '@/features/practice/data/flashcard-data';
import { getVocabularySet, getVocabularySetWords, setsKey } from '@/features/vocabulary/services/vocabulary-sets-service';
import { BackLink } from "@/features/web/components/back-link";
import { useModelSpeech } from "@/features/web/practice/voice/use-model-speech";
import { cn } from '@/features/web/styles/cn';

type Card = { id: string | number; japanese: string; reading: string; meaning: string; example?: string; exampleMeaning?: string };
type Front = 'japanese' | 'meaning';

const jp = "font-['Noto_Sans_JP',sans-serif]";

function speak(text: string, rate = 0.9) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.rate = rate;
  window.speechSynthesis.speak(utterance);
}

const shuffled = <T,>(items: readonly T[]) => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap]!, copy[index]!];
  }
  return copy;
};

export default function VocabularyFlashcardsRoute() {
  const { setId } = useLocalSearchParams<{ setId?: string }>();
  return setId ? <SetFlashcards key={setId} setId={setId} /> : <Flashcards title="Flashcard từ vựng" cards={flashcardWords} backHref="/vocabulary" />;
}

function SetFlashcards({ setId }: { setId: string }) {
  const set = useQuery({ queryKey: [...setsKey, setId], queryFn: ({ signal }) => getVocabularySet(setId, signal) });
  const words = useQuery({ queryKey: [...setsKey, setId, 'words'], queryFn: ({ signal }) => getVocabularySetWords(setId, signal) });

  if (set.isPending || words.isPending) {
    return <p className="mg-reset py-24 text-center text-[15px] text-slate-500">Đang tải flashcard…</p>;
  }
  if (set.isError || words.isError) {
    return (
      <div className="mg-reset py-24 text-center">
        <p className="text-[15px] text-slate-600 dark:text-neutral-300">Không tải được bộ từ.</p>
        <button
          type="button"
          onClick={() => {
            void set.refetch();
            void words.refetch();
          }}
          className="mt-3 text-[14px] font-semibold underline underline-offset-4"
        >
          Thử lại
        </button>
      </div>
    );
  }
  return (
    <Flashcards
      title={set.data.title}
      {...(set.data.level ? { level: set.data.level } : {})}
      cards={words.data}
      backHref={`/vocabulary/sets/${encodeURIComponent(setId)}`}
    />
  );
}

function Flashcards({ title, level, cards, backHref }: { title: string; level?: string; cards: readonly Card[]; backHref: string }) {
  const [front, setFront] = useState<Front>('japanese');
  const [deck, setDeck] = useState<readonly Card[]>(cards);
  const [round, setRound] = useState(0);

  const restart = (next: readonly Card[]) => {
    setDeck(next);
    setRound((value) => value + 1);
  };

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1100px] flex-col pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--app-border)] pb-5">
        <div>
          <BackLink href={backHref} label={backHref === '/vocabulary' ? 'Thư viện từ vựng' : 'Bộ từ'} />
          <h1 className="mt-1 flex items-baseline gap-3 text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">
            {level ? <span className="text-[var(--brand-deep)]">{level}</span> : null}
            {title}
          </h1>
          <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">Flashcard · {cards.length} từ</p>
        </div>
        <div className="flex items-center gap-4 text-[14px]">
          <label className="flex items-center gap-2 text-slate-500 dark:text-neutral-400">
            Mặt trước
            <select
              value={front}
              onChange={(event) => {
                setFront(event.target.value as Front);
                setRound((value) => value + 1);
              }}
              className="rounded-md border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-1 text-slate-900 dark:text-white"
            >
              <option value="japanese">Tiếng Nhật</option>
              <option value="meaning">Nghĩa</option>
            </select>
          </label>
          <button type="button" onClick={() => restart(shuffled(cards))} className="font-medium text-slate-600 hover:text-slate-950 dark:text-neutral-300 dark:hover:text-white">
            Xáo trộn
          </button>
        </div>
      </div>

      {deck.length ? (
        <Session key={round} deck={deck} front={front} onRestart={restart} />
      ) : (
        <p className="py-24 text-center text-[15px] text-slate-500">Bộ từ chưa có từ vựng.</p>
      )}
    </div>
  );
}

type Mark = 'known' | 'again';

function Session({ deck, front, onRestart }: { deck: readonly Card[]; front: Front; onRestart: (deck: readonly Card[]) => void }) {
  const [index, setIndex] = useState(0);
  // What the learner said about each card, and whether the deck has been gone through to the end.
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const [finished, setFinished] = useState(false);
  // "Nghe" uses the AI platform's VOICEVOX voice when it is reachable, the browser's voice otherwise.
  const model = useModelSpeech(0.9);
  const sayWord = (text: string, rate = 0.9) => {
    void model.speak(text, rate).then((played) => {
      if (!played) speak(text, rate);
    });
  };
  const [revealed, setRevealed] = useState(false);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));
  const card = deck[index]!;
  const isLast = index >= deck.length - 1;

  const rate = (mark: Mark) => {
    setMarks((current) => ({ ...current, [index]: mark }));
    if (isLast) setFinished(true);
    else go(index + 1);
  };

  const go = (next: number) => {
    if (next < 0 || next >= deck.length) return;
    setIndex(next);
    setRevealed(false);
    setSeen((current) => new Set(current).add(next));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        setRevealed((value) => !value);
      } else if (event.key === 'ArrowLeft') go(index - 1);
      else if (event.key === 'ArrowRight') go(index + 1);
      else if (event.key.toLowerCase() === 'p') sayWord(card.japanese);
      else if (revealed && event.key === '1') rate('again');
      else if (revealed && event.key === '2') rate('known');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const textButton =
    'rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-500 hover:text-slate-900 disabled:opacity-30 dark:text-neutral-400 dark:hover:text-white';

  const knownCount = Object.values(marks).filter((mark) => mark === 'known').length;
  const againCards = deck.filter((_, cardIndex) => marks[cardIndex] !== 'known');

  if (finished) {
    return (
      <div className="mx-auto w-full max-w-[560px] py-16 text-center" aria-live="polite">
        <p className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Xong lượt học</p>
        <p className="mt-2 text-[44px] font-bold tabular-nums text-slate-950 dark:text-white">
          {knownCount}
          <span className="text-[24px] font-semibold text-slate-400"> / {deck.length}</span>
        </p>
        <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">
          {againCards.length ? `${againCards.length} thẻ chưa nhớ, nên ôn lại ngay.` : 'Bạn đã nhớ hết các thẻ trong bộ này.'}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {againCards.length ? (
            <button
              type="button"
              onClick={() => onRestart(againCards)}
              className="h-10 rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)]"
            >
              Ôn lại {againCards.length} thẻ chưa nhớ
            </button>
          ) : null}
          <button type="button" onClick={() => onRestart(shuffled(deck))} className={textButton}>
            Học lại từ đầu (xáo trộn)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section aria-live="polite" className="min-w-0">
        <div className="mb-3 flex justify-end text-[13px] text-slate-500 dark:text-neutral-400">
          <span className="tabular-nums">
            {index + 1} / {deck.length}
          </span>
        </div>
        <div className="mb-6 h-px bg-[var(--app-border)]">
          <div className="h-px bg-[var(--brand)] transition-[width] duration-300" style={{ width: `${((index + 1) / deck.length) * 100}%` }} />
        </div>

        <button
          type="button"
          onClick={() => setRevealed(!revealed)}
          aria-label={revealed ? 'Úp thẻ' : 'Lật thẻ'}
          className="flex min-h-[340px] w-full flex-col items-center justify-center rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-8 py-10 text-center transition hover:border-slate-300 dark:hover:border-neutral-600"
        >
          {front === 'japanese' || revealed ? (
            <span lang="ja" className={`${jp} leading-tight text-slate-950 dark:text-white`} style={{ fontSize: revealed ? 56 : 72 }}>
              {card.japanese}
            </span>
          ) : (
            <span className="max-w-[460px] text-[28px] font-semibold text-slate-900 dark:text-white">{card.meaning}</span>
          )}

          {revealed ? (
            <div className="mt-4 w-full max-w-[460px]">
              <p lang="ja" className={`${jp} text-[17px] text-slate-500 dark:text-neutral-400`}>
                {card.reading}
              </p>
              <p className="mt-2 text-[20px] font-semibold text-[var(--brand-deep)]">{card.meaning}</p>
              {card.example ? (
                <div className="mt-6 border-t border-[var(--app-border)] pt-4 text-left">
                  <p lang="ja" className={`${jp} text-[16px] text-slate-900 dark:text-neutral-100`}>
                    {card.example}
                  </p>
                  {card.exampleMeaning ? <p className="mt-1 text-[14px] text-slate-500 dark:text-neutral-400">{card.exampleMeaning}</p> : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </button>

        {revealed ? (
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => rate('again')}
              className="h-11 min-w-[150px] rounded-lg border border-[#B23A3A] px-4 text-[14px] font-semibold text-[#B23A3A] transition hover:bg-[#B23A3A]/10"
            >
              Chưa nhớ <kbd className="ml-1 text-[11px] opacity-60">1</kbd>
            </button>
            <button
              type="button"
              onClick={() => rate('known')}
              className="h-11 min-w-[150px] rounded-lg border border-[#2E7D4F] px-4 text-[14px] font-semibold text-[#2E7D4F] transition hover:bg-[#2E7D4F]/10"
            >
              Đã nhớ <kbd className="ml-1 text-[11px] opacity-60">2</kbd>
            </button>
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-1">
          <button type="button" onClick={() => sayWord(card.japanese)} className={`flex items-center gap-1.5 ${textButton}`}>
            <VolumeUpOutlinedIcon fontSize="small" /> {model.state === 'loading' ? 'Đang tạo giọng…' : 'Nghe'}
          </button>
          <button type="button" onClick={() => sayWord(card.japanese, 0.6)} className={textButton}>
            Nghe chậm
          </button>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className={textButton}>
              ← Thẻ trước
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={isLast}
              className="ml-2 h-10 min-w-[112px] rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-30"
            >
              Thẻ sau →
            </button>
          </div>
        </div>
      </section>

      <aside className="lg:border-l lg:border-[var(--app-border)] lg:pl-8">
        <h2 className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Danh sách thẻ</h2>
        <p className="mt-1 text-[13px] text-slate-400">
          Đã xem {seen.size} / {deck.length} · nhớ {knownCount}
        </p>
        <ol className="mt-4 max-h-[420px] overflow-y-auto pr-1 [scrollbar-width:thin]">
          {deck.map((item, itemIndex) => {
            const current = itemIndex === index;
            return (
              <li key={`${item.id}-${itemIndex}`}>
                <button
                  type="button"
                  onClick={() => go(itemIndex)}
                  aria-current={current ? 'true' : undefined}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[15px] transition hover:bg-[var(--app-surface-2)]',
                    current ? 'bg-[var(--app-surface-2)] text-slate-950 dark:text-white' : 'text-slate-700 dark:text-neutral-300',
                    !current && !seen.has(itemIndex) && 'opacity-40',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: marks[itemIndex] === 'known' ? '#2E7D4F' : marks[itemIndex] === 'again' ? '#B23A3A' : 'transparent' }}
                  />
                  <span className="w-5 shrink-0 text-[12px] tabular-nums text-slate-400">{itemIndex + 1}</span>
                  <span lang="ja" className={`${jp} min-w-0 flex-1 truncate`}>
                    {item.japanese}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-8 space-y-1.5 text-[12px] text-slate-400">
          <p>
            <kbd className="font-semibold text-slate-500">Space</kbd> lật thẻ · <kbd className="font-semibold text-slate-500">← →</kbd> thẻ trước / sau
          </p>
          <p>
            <kbd className="font-semibold text-slate-500">P</kbd> nghe · <kbd className="font-semibold text-slate-500">1</kbd> chưa nhớ · <kbd className="font-semibold text-slate-500">2</kbd> đã nhớ
          </p>
        </div>
      </aside>
    </div>
  );
}
