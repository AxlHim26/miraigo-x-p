import type { Metadata } from "next";

import "@/app/globals.css";
import Providers from "@/app/providers";

export const metadata: Metadata = {
  title: "MiraiGo Admin",
  description: "Quản lý khóa học, học liệu và tài khoản MiraiGo"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
