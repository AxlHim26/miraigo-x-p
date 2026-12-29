import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import type { ReactNode } from "react";

export function Heading({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-4">
    <div className="min-w-0">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {children && <div className="secondary mt-1">{children}</div>}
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
  return <div className="secondary p-8 text-center">{children}</div>;
}

export function Search({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <TextField type="search" label={label} sx={{ minWidth: 0, flex: "1 1 210px" }} value={value} onChange={event => onChange(event.target.value)} />;
}

export function Filter({ label, value, onChange, options }: {
  label: string; value: string; onChange: (value: string) => void; options: Record<string, string>
}) {
  return <TextField select label={label} value={value} onChange={event => onChange(event.target.value)} sx={{ minWidth: 145, maxWidth: "100%" }}>
    {Object.entries(options).map(([key, name]) => <MenuItem key={key} value={key}>{name}</MenuItem>)}
  </TextField>;
}

export function Switcher({ labels, current, select }: { labels: string[]; current: number; select: (index: number) => void }) {
  return <div className="flex flex-wrap gap-2">
    {labels.map((label, index) => <button type="button" key={label} className={current === index ? "action" : "subtle"}
      aria-pressed={current === index} onClick={() => select(index)}>{label}</button>)}
  </div>;
}
