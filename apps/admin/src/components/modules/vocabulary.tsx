"use client";

import CommunityDialog, { type CommunityAction } from "./community-dialog";
import type { WordSet } from "@/lib/resources";
import Chevron from "@mui/icons-material/ChevronRightRounded";
import Alert from "@mui/material/Alert";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Empty, QueryState, Search, Filter } from "@/components/common/workspace";
import { communityQuery, wordsQuery, vocabPage, vocabDetail, importVocabulary } from "@/lib/resources";
import { levels, matches } from "@/lib/content";

type WordRow = { id: number | string; term: string; reading: string; meaning: string; example?: string; exampleMeaning?: string };

function Words({ words, actions }: { words: WordRow[]; actions?: (id: number | string) => React.ReactNode }) {
  const [search, setSearch] = useState("");
  const filtered = words.filter(w => matches(search, w.term, w.reading, w.meaning));
  return <>
    <div className="flex items-center gap-3">
      <Search label="Tìm từ, cách đọc hoặc nghĩa" value={search} onChange={setSearch}/>
      <span className="secondary">{filtered.length} từ</span>
    </div>
    <div className="admin-panel max-h-[65vh] divide-y overflow-auto">
      {filtered.map(w => <div key={w.id} className="row flex-wrap">
        <div className="min-w-0 flex-[1_1_140px]">
          <strong className="text-lg">{w.term}</strong>
          <p className="secondary">{w.reading}</p>
        </div>
        <div className="flex-[3_1_200px]">
          <p className="font-semibold">{w.meaning}</p>
          {w.example && <p className="secondary">{w.example} {w.exampleMeaning}</p>}
        </div>
        {actions?.(w.id)}
      </div>)}
      {!filtered.length && <Empty>Không tìm thấy từ.</Empty>}
    </div>
  </>;
}

function PublicWords({ active, edit }: { active: WordSet; edit: (action: CommunityAction) => void }) {
  const query = useQuery(wordsQuery(active.id));
  const byId = new Map(query.data?.map(word => [word.id, word]));
  return <><QueryState query={query}/>
    {query.data && <Words words={query.data.map(word => ({ ...word, term: word.japanese }))} actions={active.canEdit ? id => {
      const word = byId.get(String(id));
      if (!word) return null;
      return <div className="flex gap-2">
        <button className="subtle" onClick={() => edit({ kind: "word", set: active, word })}>Sửa</button>
        <button className="subtle text-red-700" onClick={() => edit({ kind: "word", set: active, word, deleting: true })}>Xóa</button>
      </div>;
    } : undefined}/>}
  </>;
}

export function Community() {
  const query = useQuery(communityQuery);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("all");
  const [selected, setSelected] = useState<string>();
  const [dialog, edit] = useState<CommunityAction>();
  const modal = dialog && <CommunityDialog action={dialog} close={id => { setSelected(id); edit(undefined); }}/>;
  const active = query.data?.find(item => item.id === selected);
  const visible = query.data?.filter(item => (level === "all" || item.level === level) && matches(search, item.title, item.description));
  if (active) return <>
    <div className="flex flex-wrap items-center gap-4">
      <button className="subtle" onClick={() => setSelected(undefined)}>← Bộ từ cộng đồng</button>
      <h2 className="heading">{active.title}</h2>
    </div>
    {active.canEdit ? <div className="flex flex-wrap gap-3">
      <button className="action" onClick={() => edit({ kind: "word", set: active })}>Thêm từ</button>
      <button className="subtle" onClick={() => edit({ kind: "set", set: active })}>Sửa bộ từ</button>
      <button className="subtle text-red-700" onClick={() => edit({ kind: "set", set: active, deleting: true })}>Xóa bộ từ</button>
    </div> : <p className="secondary">Chỉ chủ sở hữu mới có thể chỉnh sửa bộ từ này.</p>}
    <PublicWords active={active} edit={edit}/>
    {modal}
  </>;
  return <>
    <div className="flex flex-wrap gap-3">
      <Search label="Tìm bộ từ" value={search} onChange={setSearch}/>
      <Filter label="Cấp độ" value={level} onChange={setLevel} options={{ all: "Tất cả", ...levels }}/>
      <button className="action" onClick={() => edit({ kind: "set" })}>Tạo bộ từ công khai</button>
    </div>
    {modal}
    <QueryState query={query}/>
    <div className="admin-panel divide-y">
      {visible?.map(item => <button key={item.id} className="row w-full" onClick={() => setSelected(item.id)}>
        <span className="badge">{item.level || "—"}</span>
        <span className="flex-1">
          <strong>{item.title}</strong>
          <span className="secondary block">{item.description}</span>
        </span>
        <span className="secondary">{item.wordCount} từ</span><Chevron className="text-slate-400"/>
      </button>)}
      {visible?.length === 0 && <Empty>Không tìm thấy bộ từ công khai.</Empty>}
    </div>
  </>;
}

function VocabEntries({ id, page, back }: { id: number; page: number; back: () => void }) {
  const client = useQueryClient();
  const query = useQuery(vocabDetail(id));
  const [file, setFile] = useState<File>();
  const upload = useMutation({
    mutationFn: (selected: File) => importVocabulary(selected, id),
    onSuccess: async () => {
      setFile(undefined);
      await Promise.all([vocabPage(page), vocabDetail(id)].map(({ queryKey }) => client.invalidateQueries({ queryKey })));
    }
  });
  const valid = file && file.size > 0 && /\.xlsx$/i.test(file.name);
  return <>
    <div className="flex flex-wrap items-center gap-4">
      <button className="subtle" disabled={upload.isPending} onClick={back}>← Kho từ</button>
      <h2 className="heading">{query.data?.title}</h2>
    </div>
    <QueryState query={query}/>
    {query.data && <>
      <div className="admin-panel space-y-4 p-5">
        <h3 className="font-semibold">Thêm từ bằng Excel</h3>
        <p className="secondary">Dùng trang tính đầu tiên của tệp .xlsx. Dòng đầu là tiêu đề. Xếp cột theo thứ tự Term, Reading, Meaning, Example, Level. Ba cột đầu bắt buộc có dữ liệu. Nhập lại cùng tệp có thể tạo từ trùng.</p>
        <div className="flex flex-wrap items-center gap-4">
          <input aria-label="Tệp từ vựng Excel" key={upload.submittedAt} className="max-w-full text-sm"
            type="file" accept=".xlsx" disabled={upload.isPending}
            onChange={e => { upload.reset(); setFile(e.target.files?.[0]); }}/>
          <button className="action" disabled={!valid || upload.isPending} onClick={() => file && upload.mutate(file)}>
            {upload.isPending ? "Đang nhập…" : "Nhập vào kho từ"}
          </button>
        </div>
        {file && !valid && <Alert severity="warning">Chọn tệp Excel .xlsx có dữ liệu.</Alert>}
        {upload.error && <Alert severity="error">{upload.error.message}</Alert>}
        {upload.data && <Alert severity={upload.data.errors?.length ? "warning" : "success"}>
          Đã nhập {upload.data.successCount}/{upload.data.totalRows} dòng.
          <ul className="max-h-48 overflow-auto">{upload.data.errors?.map((error, i) => <li key={i}>{error}</li>)}</ul>
        </Alert>}
      </div>
      <Words words={query.data.entries ?? []}/>
    </>}
  </>;
}

export function VocabCourses() {
  const [page, setPage] = useState(0);
  const query = useQuery(vocabPage(page));
  const [selected, setSelected] = useState<number>();
  if (selected) return <VocabEntries id={selected} page={page} back={() => setSelected(undefined)}/>;
  return <>
    <QueryState query={query}/>
    {query.data && <>
      <div className="admin-panel divide-y">
        {query.data.content.map(item => <button key={item.id} className="row w-full" onClick={() => setSelected(item.id)}>
          <span className="badge">{item.level || "—"}</span>
          <strong className="flex-1">{item.title}</strong>
          <span className="secondary">{item.totalWords ?? 0} từ</span><Chevron className="text-slate-400"/>
        </button>)}
        {!query.data.content.length && <Empty>Chưa có kho từ trên máy chủ để nhập Excel. Bộ từ cộng đồng được lưu riêng.</Empty>}
      </div>
      {query.data.totalPages > 1 && <div className="flex items-center justify-center gap-3">
        <button className="subtle" disabled={!page} onClick={() => setPage(page - 1)}>Trước</button>
        {page + 1} / {query.data.totalPages}
        <button className="subtle" disabled={page + 1 >= query.data.totalPages} onClick={() => setPage(page + 1)}>Sau</button>
      </div>}
    </>}
  </>;
}
