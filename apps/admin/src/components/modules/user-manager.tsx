"use client";

import Add from "@mui/icons-material/AddRounded";
import Edit from "@mui/icons-material/EditOutlined";
import Delete from "@mui/icons-material/DeleteOutlineRounded";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useAdmin } from "@/components/auth/auth-guard";
import CrudDialog, { textField } from "@/components/common/crud-dialog";
import { Empty, Filter, Heading, QueryState, Search } from "@/components/common/workspace";
import { matches, roles } from "@/lib/content";
import { createUser, deleteUser, updateUser } from "@/lib/lms-api";
import { usersQuery } from "@/lib/resources";
import type { UserAccount, UserRole } from "@/lib/types";

type Action = { action: "create"; user?: undefined } | { action: "edit" | "delete"; user: UserAccount };

export default function UserManager() {
  const profile = useAdmin();
  const users = useQuery(usersQuery);
  const [dialog, setDialog] = useState<Action>();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const visible = users.data?.filter(user => (role === "all" || user.role === role) && matches(search, user.username, user.email));
  return <>
    <Heading title="Tài khoản" action={<button className="action" onClick={() => setDialog({ action: "create" })}>
      <Add fontSize="small" /> Thêm tài khoản
    </button>}>
      Học viên học trên web và ứng dụng. Giảng viên duyệt đề JLPT trong mục Cá nhân trên X-P.
    </Heading>
    <div className="flex flex-wrap gap-3">
      <Search label="Tìm tên đăng nhập hoặc email" value={search} onChange={setSearch}/>
      <Filter label="Vai trò" value={role} onChange={setRole} options={{ all: "Tất cả", ...roles }}/>
    </div>
    <QueryState query={users}/>
    <section className="admin-panel divide-y">
      {visible?.map(user => <div key={user.id} className="row flex-wrap">
        <div className="min-w-0 flex-[1_1_220px]">
          <p className="font-semibold">{user.username} {profile.id === user.id && <span className="text-blue-700">(Bạn)</span>}</p>
          <p className="secondary">{user.email}</p>
        </div>
        <span className="min-w-28 text-sm font-semibold text-blue-700">{roles[user.role]}</span>
        <span className="secondary hidden sm:block">Ngày tạo {new Date(user.createdAt).toLocaleDateString("vi-VN")}</span>
        <div className="ml-auto">
          <IconButton aria-label={"Sửa " + user.username} onClick={() => setDialog({ action: "edit", user })}><Edit fontSize="small"/></IconButton>
          <IconButton disabled={profile.id === user.id} aria-label={"Xóa " + user.username} color="error"
            onClick={() => setDialog({ action: "delete", user })}><Delete fontSize="small"/></IconButton>
        </div>
      </div>)}
      {visible?.length === 0 && <Empty>Không tìm thấy tài khoản.</Empty>}
    </section>
    {dialog && <UserDialog {...dialog} close={() => setDialog(undefined)}/>}
  </>;
}

function UserDialog({ action, user, close }: Action & { close: () => void }) {
  const profile = useAdmin();
  const client = useQueryClient();
  const self = profile.id === user?.id;
  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      if (action === "delete") return deleteUser(user.id);
      const password = String(data.get("password"));
      if (password && (password.trim() !== password || password.length < 6)) {
        throw new Error("Mật khẩu cần ít nhất 6 ký tự và không có khoảng trắng ở đầu hoặc cuối.");
      }
      const fields = {
        username: textField(data, "username"), email: textField(data, "email"),
        role: self ? profile.role : textField(data, "role") as UserRole
      };
      if (fields.username.length < 3) throw new Error("Tên đăng nhập cần ít nhất 3 ký tự.");
      if (user) await updateUser(user.id, { ...fields, password: password || undefined });
      else await createUser({ ...fields, password });
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: usersQuery.queryKey });
      if (self) await client.invalidateQueries({ queryKey: ["session"] });
      close();
    }
  });
  const deleting = action === "delete";
  return <CrudDialog title={deleting ? "Xóa tài khoản" : user ? "Sửa tài khoản" : "Thêm tài khoản"}
    deleting={deleting} onClose={close} onSubmit={mutation.mutate} loading={mutation.isPending} error={mutation.error}>
    {deleting ? <p>Xóa vĩnh viễn tài khoản <strong>{user.username}</strong> và dữ liệu liên quan?</p> : <>
      <TextField name="username" label="Tên đăng nhập" required defaultValue={user?.username}
        slotProps={{ htmlInput: { minLength: 3, maxLength: 50 } }}/>
      <TextField name="email" label="Email" required type="email" defaultValue={user?.email}/>
      <TextField name="role" label="Vai trò" select disabled={self} defaultValue={user?.role ?? "USER"}>
        {Object.entries(roles).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
      </TextField>
      <TextField name="password" type="password" label="Mật khẩu" required={!user} autoComplete="new-password"
        helperText={user ? "Để trống để giữ mật khẩu hiện tại." : "Tối thiểu 6 ký tự."} slotProps={{ htmlInput: { minLength: 6 } }}/>
    </>}
  </CrudDialog>;
}
