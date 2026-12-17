import { useEffect } from 'react';

import type { DialoguePreviewProps } from '@/features/ai/ai-dialogue-preview';
import WebLink from '@/features/web/components/web-link';

const jp = "font-['Noto_Sans_JP',sans-serif]";

/** Web: minimal scenario brief before the speaking call starts. */
export function DialoguePreview({ scene, threadId, onStart }: DialoguePreviewProps) {
  const backHref = threadId ? `/practice/chat/${threadId}` : '/practice/chat';
  const opening = scene.opening.japanese.replace(/\(([^)]*)\)/g, '').replace(/\n/g, ' ');

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) onStart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="mg-reset mx-auto flex w-full max-w-[680px] flex-col pb-12">
      <div className="border-b border-[var(--app-border)] pb-5">
        <WebLink href={backHref} className="text-[14px] font-medium text-slate-500 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-white">
          ← Trò chuyện AI
        </WebLink>
        <p className="mt-4 text-[13px] text-slate-500 dark:text-neutral-400">
          <span className="font-semibold text-[var(--brand-deep)]">{scene.level}</span> · {scene.duration} · Nói và nghe
        </p>
        <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-950 dark:text-white">{scene.title}</h1>
        <p className="mt-1 text-[15px] text-slate-500 dark:text-neutral-400">{scene.description}</p>
      </div>

      <dl className="mt-8 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)] text-[15px]">
        <div className="flex gap-6 py-3">
          <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">AI đóng vai</dt>
          <dd className="font-medium text-slate-950 dark:text-white">{scene.role}</dd>
        </div>
        <div className="flex gap-6 py-3">
          <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">Số lượt</dt>
          <dd className="font-medium text-slate-950 dark:text-white">{scene.rounds.length} lượt nói</dd>
        </div>
        <div className="flex gap-6 py-3">
          <dt className="w-28 shrink-0 text-slate-500 dark:text-neutral-400">Câu mở đầu</dt>
          <dd>
            <span lang="ja" className={`${jp} block text-slate-950 dark:text-white`}>{opening}</span>
            <span className="mt-0.5 block text-[14px] text-slate-500 dark:text-neutral-400">{scene.opening.vietnamese}</span>
          </dd>
        </div>
      </dl>

      <section className="mt-8" aria-labelledby="dialogue-goals">
        <h2 id="dialogue-goals" className="text-[13px] font-semibold text-slate-500 dark:text-neutral-400">Mục tiêu</h2>
        <ol className="mt-2 divide-y divide-[var(--app-border)] border-y border-[var(--app-border)]">
          {scene.objectives.map((objective, idx) => (
            <li key={objective} className="flex gap-5 py-3 text-[15px] text-slate-900 dark:text-neutral-100">
              <span className="w-4 text-[13px] tabular-nums text-slate-400">{idx + 1}</span>
              {objective}
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 flex items-center justify-end gap-4">
        <span className="text-[12px] text-slate-400">Cần micro · Enter để bắt đầu</span>
        <button
          type="button"
          onClick={onStart}
          className="h-10 min-w-[112px] rounded-lg bg-[var(--brand)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--brand-deep)]"
        >
          Bắt đầu luyện nói
        </button>
      </div>
    </div>
  );
}
