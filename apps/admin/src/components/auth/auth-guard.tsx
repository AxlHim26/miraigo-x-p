"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import { useQuery } from "@tanstack/react-query";
import { createContext, useContext } from "react";

import { getProfile } from "@/lib/lms-api";
import type { AdminProfile } from "@/lib/types";

const Profile = createContext<AdminProfile | null>(null);

export function useAdmin() {
  const profile = useContext(Profile);
  if (!profile) throw new Error("Thiếu thông tin quản trị viên.");
  return profile;
}

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const session = useQuery({
    queryKey: ["session"], queryFn: getProfile, retry: false,
    staleTime: 0, refetchOnWindowFocus: true, refetchOnMount: "always"
  });
  if (session.data?.role === "ADMIN" && !session.isError) {
    return <Profile.Provider value={session.data}>{children}</Profile.Provider>;
  }
  return (
    <div className="grid min-h-screen place-items-center p-4">
      {session.isPending ? <CircularProgress aria-label="Kiểm tra phiên đăng nhập" /> :
        <Alert severity="error" action={<Button onClick={() => session.refetch()}>Thử lại</Button>}>
          {session.error?.message || "Tài khoản không có quyền truy cập."}
        </Alert>}
    </div>
  );
}
