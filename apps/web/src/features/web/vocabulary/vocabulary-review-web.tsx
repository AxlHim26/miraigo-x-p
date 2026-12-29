import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import {
  dueVocabularyKey,
  getDueVocabulary,
  submitVocabularyReview,
  vocabularyProgressKey,
  type ReviewRating,
  type VocabularyEntry,
} from "@/features/vocabulary/services/vocabulary-service";
import WebLink from "@/features/web/components/web-link";
import { BackLink } from "@/features/web/components/back-link";
import { cn } from "@/features/web/styles/cn";

const jp = "font-['Noto_Sans_JP',sans-serif]";

const RATINGS: { value: ReviewRating; label: string; hint: string; color: string }[] = [
  { value: 0, label: "Chưa nhớ", hint: "ôn lại ngay", color: "#B23A3A" },
  { value: 1, label: "Khó", hint: "ôn sớm", color: "#B7791F" },
  { value: 2, label: "Nhớ được", hint: "giãn lịch", color: "#2E7D4F" },
  { value: 3, label: "Dễ", hint: "giãn xa hơn", color: "#2F6F8F" },
];

/** TEMPORARY preview words, used only while nothing is due, so the page can be reviewed. Not saved. */
const MOCK_DUE: VocabularyEntry[] = [
  { id: -1, term: "勉強", reading: "べんきょう", meaning: "học tập", example: "毎日日本語を勉強します。", level: "N5" },
  { id: -2, term: "約束", reading: "やくそく", meaning: "lời hứa, cuộc hẹn", example: "友達と約束があります。", level: "N4" },
  { id: -3, term: "経験", reading: "けいけん", meaning: "kinh nghiệm", example: "海外で働いた経験があります。", level: "N4" },
  { id: -4, term: "届ける", reading: "とどける", meaning: "chuyển đến, giao", example: "荷物を届けてください。", level: "N3" },
  { id: -5, term: "景色", reading: "けしき", meaning: "phong cảnh", example: "山の上から見る景色はきれいです。", level: "N4" },
  { id: -6, term: "相談", reading: "そうだん", meaning: "bàn bạc, hỏi ý kiến", example: "先生に相談しました。", level: "N4" },
];

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  window.speechSynthesis.speak(utterance);
}

function Session({ entries, mock }: { entries: VocabularyEntry[]; mock: boolean }) {
  const queryClient = useQueryClient();
  const [queue] = React.useState(entries);
  const [index, setIndex] = React.useState(0);
  const [revealed, setRevealed] = React.useState(false);
  const [tally, setTally] = React.useState<Record<ReviewRating, number>>({ 0: 0, 1: 0, 2: 0, 3: 0 });
  const card = queue[index];

  const advance = (rating: ReviewRating) => {
    setTally((current) => ({ ...current, [rating]: current[rating] + 1 }));
    setRevealed(false);
    setIndex((current) => current + 1);
  };

  const mutation = useMutation({
    mutationFn: ({ id, rating }: { id: number; rating: ReviewRating }) => submitVocabularyReview(id, rating),
    onSuccess: (_, { id, rating }) => {
      queryClient.setQueryData<VocabularyEntry[]>(dueVocabularyKey, (current) => current?.filter((entry) => entry.id !== id));
      void queryClient.invalidateQueries({ queryKey: ["feature", "/vocabulary"] });
      void queryClient.invalidateQueries({ queryKey: ["vocabulary", "stats"] });
      void queryClient.invalidateQueries({ queryKey: vocabularyProgressKey });
      advance(rating);
    },
  });

  const rate = (rating: ReviewRating) => {
    if (!card || !revealed || mutation.isPending) return;
    if (mock) advance(rating);
    else mutation.mutate({ id: card.id, rating });
  };

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === " ") {
        event.preventDefault();
        setRevealed(true);
      } else if (["1", "2", "3", "4"].includes(event.key)) rate((Number(event.key) - 1) as ReviewRating);
      else if (event.key.toLowerCase() === "p" && card) speak(card.term);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!card) {
    const total = index;
    return (
      <div className="mt-10">
        <p className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Xong lượt ôn</p>
        <p className="mt-1 text-[28px] font-bold text-slate-950 dark:text-white">Đã ôn {total} từ</p>
        <dl className="mt-6 grid grid-cols-4 divide-x divide-[var(--app-border)] border-y border-[var(--app-border)]">
          {RATINGS.map((item) => (
            <div key={item.value} className="px-4 py-4">
              <dt className="text-[13px] text-slate-500 dark:text-neutral-400">{item.label}</dt>
              <dd className="mt-1 text-[24px] font-bold tabular-nums" style={{ color: item.color }}>
                {tally[item.value]}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex gap-2">
          <WebLink href="/vocabulary" className="h-10 rounded-lg bg-[var(--brand)] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)]">
            Về thư viện
          </WebLink>
          <WebLink href="/practice/flashcard" className="rounded-lg px-4 py-2.5 text-[14px] font-medium text-slate-600 hover:text-slate-950 dark:text-neutral-300">
            Học thêm bằng flashcard
          </WebLink>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_240px]">
      <div>
        <div className="flex justify-between text-[13px] text-slate-500 dark:text-neutral-400">
          <span>
            {card.level ? <span className="font-semibold text-[var(--brand-deep)]">{card.level} · </span> : null}
            Thẻ {index + 1} / {queue.length}
          </span>
          <span>Space lật thẻ · 1–4 đánh giá · P nghe</span>
        </div>
        <div className="mt-2 h-px bg-[var(--app-border)]">
          <div className="h-px bg-[var(--brand)] transition-[width] duration-300" style={{ width: `${(index / queue.length) * 100}%` }} />
        </div>

        <button
          type="button"
          onClick={() => setRevealed(true)}
          aria-label={revealed ? undefined : "Lật thẻ để xem nghĩa"}
          className="mt-8 flex min-h-[300px] w-full flex-col items-center justify-center rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-8 py-10 text-center"
        >
          <span lang="ja" className={`${jp} text-[56px] font-medium leading-tight text-slate-950 dark:text-white`}>
            {card.term}
          </span>
          {revealed ? (
            <>
              {card.reading ? (
                <span lang="ja" className={`${jp} mt-2 text-[18px] text-slate-500 dark:text-neutral-400`}>
                  {card.reading}
                </span>
              ) : null}
              <span className="mt-4 text-[22px] font-semibold text-slate-900 dark:text-neutral-100">{card.meaning}</span>
              {card.example ? (
                <span lang="ja" className={`${jp} mt-5 max-w-[520px] border-t border-[var(--app-border)] pt-4 text-[16px] text-slate-600 dark:text-neutral-300`}>
                  {card.example}
                </span>
              ) : null}
            </>
          ) : null}
        </button>

        <div className="mt-6 flex items-center gap-1">
          <button
            type="button"
            onClick={() => speak(card.term)}
            className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white"
          >
            Nghe
          </button>
          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="ml-auto h-10 min-w-[112px] rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)]"
            >
              Lật thẻ
            </button>
          ) : null}
        </div>

        {revealed ? (
          <div role="group" aria-label="Bạn nhớ từ này thế nào" className="mt-4 grid grid-cols-4 divide-x divide-[var(--app-border)] border-y border-[var(--app-border)]">
            {RATINGS.map((item, idx) => (
              <button
                key={item.value}
                type="button"
                onClick={() => rate(item.value)}
                disabled={mutation.isPending}
                className="group flex flex-col items-start px-4 py-3 text-left transition hover:bg-[var(--app-surface-2)] disabled:opacity-50"
              >
                <span className="text-[15px] font-semibold" style={{ color: item.color }}>
                  <span className="mr-2 text-[12px] font-normal tabular-nums text-slate-400">{idx + 1}</span>
                  {item.label}
                </span>
                <span className="mt-0.5 text-[12px] text-slate-400">{item.hint}</span>
              </button>
            ))}
          </div>
        ) : null}
        {mutation.isError ? (
          <p role="alert" className="mt-3 text-[14px] text-[#B23A3A]">
            Chưa lưu được lượt ôn. Hãy chọn lại.
          </p>
        ) : null}
      </div>

      <aside className="hidden lg:block">
        <h2 className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Lượt này</h2>
        <ol className="mt-3 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
          {queue.map((entry, idx) => (
            <li key={entry.id} className={cn("flex items-center gap-3 py-2 text-[14px]", idx === index ? "font-semibold text-slate-950 dark:text-white" : idx < index ? "text-slate-400" : "text-slate-600 dark:text-neutral-300")}>
              <span className="w-5 text-[12px] font-normal tabular-nums text-slate-400">{idx + 1}</span>
              <span lang="ja" className={jp}>
                {entry.term}
              </span>
              {idx < index ? <span className="ml-auto text-[12px] font-normal">đã ôn</span> : null}
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}

export default function VocabularyReviewWeb() {
  const query = useQuery({ queryKey: dueVocabularyKey, queryFn: ({ signal }) => getDueVocabulary(signal), refetchOnWindowFocus: false });
  // TEMPORARY: preview words while nothing is due; ratings on them are not saved.
  const mock = query.isSuccess && query.data.length === 0;
  const entries = mock ? MOCK_DUE : query.data;

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1000px] flex-col pb-14">
      <div className="border-b border-[var(--app-border)] pb-5">
        <BackLink href="/vocabulary" label="Thư viện từ vựng" />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">Ôn tập đến hạn</h1>
            <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">
              {entries ? `${entries.length} từ cần ôn hôm nay. ` : ""}Chấm mức nhớ để hệ thống xếp lịch ôn tiếp.
            </p>
          </div>
          {mock ? <span className="text-[12px] font-semibold text-[#B7791F]">Đang hiển thị dữ liệu mẫu, không lưu</span> : null}
        </div>
      </div>

      {query.isPending ? (
        <p className="py-10 text-[14px] text-slate-400">Đang tải…</p>
      ) : query.isError ? (
        <p role="alert" className="py-10 text-[14px] text-[#B23A3A]">
          Không tải được danh sách ôn.{" "}
          <button type="button" onClick={() => void query.refetch()} className="font-semibold underline">
            Thử lại
          </button>
        </p>
      ) : entries ? (
        <Session key={mock ? "mock" : "due"} entries={entries} mock={mock} />
      ) : null}
    </div>
  );
}
