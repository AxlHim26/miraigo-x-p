"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import CrudDialog, { textField } from "@/components/common/crud-dialog";
import { apiRequest } from "@/lib/api-client";
import { levels } from "@/lib/content";
import { communityQuery, wordsQuery, type Word, type WordSet } from "@/lib/resources";

export type CommunityAction = (
  | { kind: "set"; set?: WordSet }
  | { kind: "word"; set: WordSet; word?: Word }
) & { deleting?: boolean };

const wordFields = [
  ["japanese", "Từ tiếng Nhật", 200], ["reading", "Cách đọc", 200], ["meaning", "Nghĩa", 1000],
  ["example", "Ví dụ", 2000], ["exampleMeaning", "Nghĩa của ví dụ", 2000]
] as const;

export default function CommunityDialog({ action, close }: { action: CommunityAction; close: (id?: string) => void }) {
  const client = useQueryClient();
  const item = action.kind === "set" ? action.set : action.word;
  const save = useMutation({
    mutationFn: async (data: FormData) => {
      const base = "/api/v1/vocab/sets";
      const path = action.kind === "set" ? base : base + "/" + encodeURIComponent(action.set.id) + "/words";
      const target = item ? path + "/" + encodeURIComponent(item.id) : path;
      if (action.deleting && item) return apiRequest<void>(target, { method: "DELETE" });
      const fields = action.kind === "set" ?
        { title: textField(data, "title"), level: textField(data, "level") || null,
          description: textField(data, "description"), isCommunity: true } :
        Object.fromEntries(wordFields.map(([key]) => [key, textField(data, key)]));
      return apiRequest<{ id: string }>(target, { method: item ? "PUT" : "POST", body: JSON.stringify(fields) });
    },
    onSuccess: async result => {
      await client.invalidateQueries({ queryKey: communityQuery.queryKey });
      if (action.set) await client.invalidateQueries({ queryKey: wordsQuery(action.set.id).queryKey });
      close(action.kind === "word" ? action.set.id : result?.id);
    }
  });
  const label = action.kind === "set" ? "bộ từ công khai" : "từ vựng";
  return <CrudDialog title={(action.deleting ? "Xóa " : item ? "Sửa " : "Thêm ") + label}
    onClose={() => close(action.set?.id)} loading={save.isPending} error={save.error} onSubmit={save.mutate} deleting={action.deleting}>
    {action.deleting ? <p>Xóa vĩnh viễn {action.kind === "set" ? "bộ “" + action.set?.title + "” cùng tất cả từ bên trong" :
      "từ “" + action.word?.japanese + "”"}?</p> :
      action.kind === "set" ? <>
        <p className="secondary">Bộ từ và các từ bên trong sẽ hiển thị công khai cho cộng đồng MiraiGo.</p>
        <TextField required name="title" label="Tên bộ từ" defaultValue={action.set?.title} slotProps={{ htmlInput: { maxLength: 200 } }}/>
        <TextField name="level" label="Cấp độ" select defaultValue={action.set?.level ?? ""}>
          <MenuItem value="">Không phân cấp</MenuItem>
          {Object.keys(levels).map(key => <MenuItem key={key} value={key}>{key}</MenuItem>)}
        </TextField>
        <TextField name="description" label="Mô tả" defaultValue={action.set?.description ?? ""} multiline minRows={2}
          slotProps={{ htmlInput: { maxLength: 2000 } }}/>
      </> : wordFields.map(([key, name, maxLength], i) =>
        <TextField key={key} name={key} label={name} defaultValue={action.word?.[key] ?? ""} required={i < 3}
          slotProps={{ htmlInput: { maxLength } }}/>)}
  </CrudDialog>;
}
