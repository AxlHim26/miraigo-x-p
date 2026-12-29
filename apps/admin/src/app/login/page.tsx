"use client";

import Visibility from "@mui/icons-material/VisibilityOutlined";
import VisibilityOff from "@mui/icons-material/VisibilityOffOutlined";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import BrandLogo from "@/components/common/brand-logo";
import WaveArt from "@/components/common/wave-art";
import { loginAdmin } from "@/lib/lms-api";

export default function LoginPage() {
  const [visible, setVisible] = useState(false);
  const login = useMutation({
    mutationFn: loginAdmin,
    onSuccess: () => window.location.replace("/")
  });

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="admin-panel grid w-full max-w-4xl overflow-hidden md:grid-cols-2">
        <form className="flex flex-col gap-6 p-7 sm:p-12" onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          login.mutate({ username: String(data.get("username")).trim(), password: String(data.get("password")) });
        }}>
          <BrandLogo size="md" subtitle="Trang quản trị" />
          <div className="mt-6">
            <h1 className="text-3xl font-bold tracking-tight">Đăng nhập</h1>
            <p className="mt-2 text-sm text-slate-500">Dành cho quản trị viên MiraiGo.</p>
          </div>
          {login.error && <Alert severity="error">{login.error.message}</Alert>}
          <TextField required name="username" autoComplete="username" label="Tên đăng nhập"
            slotProps={{ htmlInput: { maxLength: 50, pattern: ".*\\S.*" } }} size="medium" />
          <TextField required name="password" autoComplete="current-password" label="Mật khẩu"
            type={visible ? "text" : "password"} size="medium" slotProps={{ input: {
              endAdornment: <InputAdornment position="end">
                <IconButton aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"} edge="end" onClick={() => setVisible(!visible)}>
                  {visible ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            } }} />
          <Button variant="contained" type="submit" size="large" disabled={login.isPending}>
            {login.isPending ? "Đang đăng nhập…" : "Đăng nhập"}
          </Button>
        </form>
        <WaveArt className="hidden md:block" />
      </div>
    </main>
  );
}
