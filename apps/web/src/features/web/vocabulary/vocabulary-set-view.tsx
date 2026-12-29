import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  deleteVocabularySet,
  deleteVocabularySetWord,
  getVocabularySet,
  getVocabularySetWords,
  setsKey,
  type VocabularySetWord,
} from "@/features/vocabulary/services/vocabulary-sets-service";
import WebLink from "@/features/web/components/web-link";
import { BackLink } from "@/features/web/components/back-link";
import { useRouter } from "@/features/web/components/web-router";
import { useLevelTone } from "@/features/web/kanji/kanji-tones";
import { cn } from "@/features/web/styles/cn";

import VocabularySetBuilder from "./vocabulary-set-builder";
import VocabularyWordBuilder from "./vocabulary-word-builder";

type Word = VocabularySetWord;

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

const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-[var(--app-surface-2)] hover:text-slate-800 disabled:opacity-30 dark:hover:text-white";

export default function VocabularySetView({ setId }: { setId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [wordBuilderOpen, setWordBuilderOpen] = useState(false);
  const [setBuilderOpen, setSetBuilderOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<Word | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [hidden, setHidden] = useState<"none" | "meaning" | "reading">("none");
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const { data: set, isLoading: isLoadingSet, isError: setError } = useQuery({
    queryKey: [...setsKey, setId],
    staleTime: 30_000, refetchOnMount: "always", refetchOnWindowFocus: true,
    queryFn: ({ signal }) => getVocabularySet(setId, signal),
  });
  const { data: words, isLoading: isLoadingWords, isError: wordsError } = useQuery({
    queryKey: [...setsKey, setId, "words"],
    staleTime: 30_000, refetchOnMount: "always", refetchOnWindowFocus: true,
    queryFn: ({ signal }) => getVocabularySetWords(setId, signal),
  });
  const { tone } = useLevelTone(set?.level ?? "N5");

  const deleteWordMutation = useMutation({
    mutationFn: (wordId: string) => deleteVocabularySetWord(setId, wordId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: setsKey }),
  });
  const deleteSetMutation = useMutation({
    mutationFn: () => deleteVocabularySet(setId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: setsKey });
      router.push("/vocabulary");
    },
  });

  const openWord = (word?: Word) => {
    setEditingWord(word);
    setWordBuilderOpen(true);
  };
  const changeHidden = (value: typeof hidden) => {
    setHidden(value);
    setRevealed(new Set());
  };

  if (isLoadingSet || isLoadingWords) {
    return (
      <div className="mg-reset mx-auto w-full max-w-[1000px] space-y-4 pt-2">
        <span className="block h-4 w-32 animate-pulse rounded bg-[var(--app-surface-2)]" />
        <span className="block h-8 w-72 animate-pulse rounded bg-[var(--app-surface-2)]" />
        <span className="block h-4 w-56 animate-pulse rounded bg-[var(--app-surface-2)]" />
      </div>
    );
  }
  if (setError || wordsError || !set) {
    return (
      <div className="mg-reset py-24 text-center">
        <p className="text-[15px] text-slate-600 dark:text-neutral-300">{set ? "Không tải được bộ từ." : "Không tìm thấy bộ từ này."}</p>
        <WebLink href="/vocabulary" className="mt-3 inline-block text-[14px] font-semibold underline underline-offset-4">
          Về Thư viện
        </WebLink>
      </div>
    );
  }

  const list = words ?? [];
  const term = normalize(search.trim());
  const visible = term
    ? list.filter((word) => normalize(`${word.japanese} ${word.reading} ${word.meaning}`).includes(term))
    : list;
  const updated = new Date(set.updatedAt);

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[1000px] flex-col pb-12">
      <div className="border-b border-[var(--app-border)] pb-6">
        <BackLink href="/vocabulary" label="Thư viện" />
        <div className="mt-2 flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-baseline gap-x-3 text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">
              {set.level ? <span style={{ color: tone.deep }}>{set.level}</span> : null}
              {set.title}
            </h1>
            {set.description ? <p className="mt-1 text-[15px] text-slate-600 dark:text-neutral-300">{set.description}</p> : null}
            <p className="mt-2 text-[13px] text-slate-400">
              {set.wordCount} từ
              {set.isCommunity ? " · Cộng đồng" : ""}
              {Number.isNaN(updated.getTime()) ? "" : ` · Cập nhật ${updated.toLocaleDateString("vi-VN")}`}
            </p>
          </div>
          <div className="flex items-center gap-1 text-[14px] font-semibold">
            {set.canEdit ? (
              <>
                <button
                  type="button"
                  onClick={() => setSetBuilderOpen(true)}
                  className="rounded-lg px-3 py-2 text-slate-600 hover:bg-[var(--app-surface-2)] hover:text-slate-950 dark:text-neutral-300 dark:hover:text-white"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  disabled={deleteSetMutation.isPending}
                  onClick={() => {
                    if (window.confirm(`Xóa bộ từ “${set.title}” và các từ trong bộ?`)) deleteSetMutation.mutate();
                  }}
                  className="rounded-lg px-3 py-2 text-[#B23A3A] hover:bg-[var(--app-surface-2)] disabled:opacity-40"
                >
                  Xoá
                </button>
              </>
            ) : null}
            <button
              type="button"
              disabled={list.length === 0}
              onClick={() => router.push(`/practice/flashcard?setId=${encodeURIComponent(setId)}`)}
              className="ml-2 flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-40"
            >
              <StyleOutlinedIcon sx={{ fontSize: 18 }} /> Học Flashcard
            </button>
          </div>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-[17px] font-semibold text-slate-900 dark:text-white">Bộ từ chưa có từ nào</p>
          {set.canEdit ? (
            <button
              type="button"
              onClick={() => openWord()}
              className="mt-5 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[var(--brand-deep)]"
            >
              Thêm từ đầu tiên
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-[14px]">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm từ, cách đọc hoặc nghĩa…"
              aria-label="Tìm trong bộ từ"
              className="min-w-[200px] flex-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-400 dark:text-white"
            />
            <div className="flex items-center gap-1" role="group" aria-label="Che để tự kiểm tra">
              <span className="mr-1 text-slate-400">Che</span>
              {(
                [
                  { id: "none", label: "Không" },
                  { id: "meaning", label: "Nghĩa" },
                  { id: "reading", label: "Cách đọc" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={hidden === item.id}
                  onClick={() => changeHidden(item.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 font-medium transition",
                    hidden === item.id ? "bg-[var(--app-surface-2)] text-slate-950 dark:text-white" : "text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {set.canEdit ? (
              <button
                type="button"
                onClick={() => openWord()}
                className="flex items-center gap-1 rounded-lg border border-[var(--app-border)] px-3 py-2 font-semibold text-slate-800 hover:border-[var(--brand-border)] hover:text-[var(--brand-deep)] dark:text-neutral-100"
              >
                <AddRoundedIcon sx={{ fontSize: 18 }} /> Thêm từ
              </button>
            ) : null}
          </div>

          {visible.length ? (
            <ol className="mt-4 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
              {visible.map((word, index) => {
                const isRevealed = revealed.has(word.id);
                const cover = (kind: "meaning" | "reading", content: React.ReactNode) =>
                  hidden === kind && !isRevealed ? (
                    <button
                      type="button"
                      onClick={() => setRevealed((current) => new Set(current).add(word.id))}
                      className="rounded bg-[var(--app-surface-2)] px-2 text-[13px] text-slate-400 hover:text-slate-700"
                    >
                      Bấm để xem
                    </button>
                  ) : (
                    content
                  );
                return (
                  <li key={word.id} className="group grid grid-cols-[28px_minmax(0,1fr)] gap-x-4 py-4 md:grid-cols-[28px_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.5fr)_auto]">
                    <span className="pt-1.5 text-[13px] tabular-nums text-slate-400">{index + 1}</span>
                    <div className="min-w-0">
                      <p lang="ja" className={`${jp} text-[22px] leading-tight text-slate-950 dark:text-white`}>
                        {word.japanese}
                      </p>
                      <p lang="ja" className={`${jp} mt-0.5 text-[14px] text-slate-500 dark:text-neutral-400`}>
                        {cover("reading", word.reading)}
                      </p>
                    </div>
                    <p className="col-start-2 mt-2 text-[16px] text-slate-800 md:col-start-auto md:mt-1 dark:text-neutral-200">
                      {cover("meaning", word.meaning)}
                    </p>
                    <div className="col-start-2 mt-2 min-w-0 md:col-start-auto md:mt-1">
                      {word.example ? (
                        <>
                          <p lang="ja" className={`${jp} text-[15px] text-slate-800 dark:text-neutral-200`}>
                            {word.example}
                          </p>
                          {word.exampleMeaning ? <p className="mt-0.5 text-[13px] text-slate-500 dark:text-neutral-400">{word.exampleMeaning}</p> : null}
                        </>
                      ) : null}
                    </div>
                    <div className="col-start-2 mt-2 flex items-start gap-0.5 md:col-start-auto md:mt-0">
                      <button type="button" onClick={() => speak(word.example || word.japanese)} aria-label={`Nghe ${word.japanese}`} className={iconButton}>
                        <VolumeUpOutlinedIcon sx={{ fontSize: 18 }} />
                      </button>
                      {set.canEdit ? (
                        <>
                          <button type="button" onClick={() => openWord(word)} aria-label={`Sửa ${word.japanese}`} className={cn(iconButton, "md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100")}>
                            <EditOutlinedIcon sx={{ fontSize: 18 }} />
                          </button>
                          <button
                            type="button"
                            disabled={deleteWordMutation.isPending}
                            onClick={() => {
                              if (window.confirm(`Xóa từ “${word.japanese}”?`)) deleteWordMutation.mutate(word.id);
                            }}
                            aria-label={`Xóa ${word.japanese}`}
                            className={cn(iconButton, "hover:text-[#B23A3A] md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100")}
                          >
                            <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
                          </button>
                        </>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="py-16 text-center text-[15px] text-slate-500">Không có từ nào khớp.</p>
          )}
        </>
      )}

      {deleteSetMutation.isError || deleteWordMutation.isError ? (
        <p className="mt-4 text-[14px] text-[#B23A3A]">Không thể xóa. Vui lòng thử lại.</p>
      ) : null}
      {wordBuilderOpen && (
        <VocabularyWordBuilder open onClose={() => setWordBuilderOpen(false)} setId={setId} {...(editingWord ? { initialData: editingWord } : {})} />
      )}
      {setBuilderOpen && <VocabularySetBuilder open onClose={() => setSetBuilderOpen(false)} initialData={set} />}
    </div>
  );
}
