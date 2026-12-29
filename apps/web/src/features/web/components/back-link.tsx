import WebLink from "@/features/web/components/web-link";
import { cn } from "@/features/web/styles/cn";

/** The one back control on web: an arrow, and the page it goes back to. Without a label it is the arrow alone. */
export function BackLink({ href, label, className }: { href: string; label?: string; className?: string }) {
  return (
    <WebLink
      href={href}
      aria-label={label ? undefined : "Quay lại"}
      className={cn(
        "group inline-flex shrink-0 items-center gap-1.5 self-start text-[14px] font-semibold text-[var(--brand-deep)] transition hover:text-[var(--brand)]",
        className,
      )}
    >
      <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 10H4.5M9 5l-5 5 5 5" />
      </svg>
      {label}
    </WebLink>
  );
}
