import type { Metadata } from "next";
import { Roboto } from "next/font/google";

import "@/app/globals.css";
import Providers from "@/app/providers";

const roboto = Roboto({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "700"], variable: "--font-roboto" });

export const metadata: Metadata = {
  title: "MiraiGo Admin",
  description: "Quản lý khóa học, học liệu và tài khoản MiraiGo"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className={roboto.variable}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
