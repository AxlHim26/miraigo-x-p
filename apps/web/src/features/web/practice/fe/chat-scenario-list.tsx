import { scenarios } from "@/features/ai/ai-catalog";
import WebLink from "@/features/web/components/web-link";

/** Role-play scenarios, offered inside AI chat as a separate speaking mode. */
export default function ChatScenarioList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <section aria-labelledby="chat-scenarios" className="mg-reset border-t border-[var(--app-border)] pt-3">
      <h2 id="chat-scenarios" className="px-1 text-[12px] font-semibold text-slate-500 dark:text-neutral-400">
        Luyện nói theo tình huống
      </h2>
      <ul className="mt-1">
        {scenarios.map((scene) => (
          <li key={scene.id}>
            <WebLink
              href={`/practice/ai-dialogue/${scene.id}`}
              onClick={onNavigate}
              className="flex items-baseline gap-2 rounded-lg px-1 py-2 text-[14px] transition hover:bg-[var(--app-surface-2)]"
            >
              <span className="min-w-0 flex-1 truncate font-medium text-slate-900 dark:text-neutral-100">{scene.title}</span>
              <span className="shrink-0 text-[12px] text-slate-400">
                {scene.level} · {scene.duration}
              </span>
            </WebLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
