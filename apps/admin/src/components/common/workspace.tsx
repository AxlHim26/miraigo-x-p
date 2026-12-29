import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import type { ReactNode } from "react";

export function Heading({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">{title}</h1>
      {children && <div className="mt-1 text-[15px] text-[var(--app-muted)]">{children}</div>}
    </div>
    {action}
  </div>;
}

export function QueryState({ query }: { query: { isPending: boolean; error: Error | null; refetch: () => unknown } }) {
  if (query.isPending) return <LinearProgress aria-label="Đang tải" />;
  return query.error ? <Alert severity="error" action={<Button onClick={() => query.refetch()}>Thử lại</Button>}>
    {query.error.message}
  </Alert> : null;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-5 py-10 text-center text-sm text-[var(--app-muted)]">{children}</div>;
}

export function Search({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <TextField type="search" label={label} sx={{ minWidth: 0, flex: "1 1 210px", width: { xs: "100%", sm: "auto" } }} value={value} onChange={event => onChange(event.target.value)} />;
}

export function Filter({ label, value, onChange, options }: {
  label: string; value: string; onChange: (value: string) => void; options: Record<string, string>
}) {
  return <TextField select label={label} value={value} onChange={event => onChange(event.target.value)} sx={{ minWidth: 145, maxWidth: "100%", flex: { xs: "1 1 145px", sm: "0 0 auto" } }}>
    {Object.entries(options).map(([key, name]) => <MenuItem key={key} value={key}>{name}</MenuItem>)}
  </TextField>;
}

export function Switcher({ labels, current, select }: { labels: string[]; current: number; select: (index: number) => void }) {
  return <div role="tablist" className="no-scrollbar -mx-4 flex max-w-[100vw] gap-1 overflow-x-auto px-4 sm:mx-0 sm:w-fit sm:max-w-full sm:px-0">
    <div className="flex shrink-0 gap-1 rounded-xl bg-[var(--app-surface-2)] p-1">
    {labels.map((label, index) => <button type="button" role="tab" key={label} aria-selected={current === index}
      className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${current === index
        ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
      onClick={() => select(index)}>{label}</button>)}
    </div>
  </div>;
}
