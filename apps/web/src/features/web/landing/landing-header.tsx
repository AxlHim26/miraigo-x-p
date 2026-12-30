import LoginIcon from "@mui/icons-material/Login";
import MenuIcon from "@mui/icons-material/Menu";
import Link from "@/features/web/components/web-link";

import BrandLogo from "@/features/web/components/brand-logo";

export default function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-stone-200/50 bg-white/80 backdrop-blur-md dark:border-stone-800/50 dark:bg-stone-950/80">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="transition-opacity hover:opacity-90">
            <BrandLogo size="md" />
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-stone-600 dark:text-stone-300 md:flex">
            <Link
              href="#features"
              className="transition-colors hover:text-mirai-600 dark:hover:text-mirai-400"
            >
              Tính năng
            </Link>
            <Link
              href="#courses"
              className="transition-colors hover:text-mirai-600 dark:hover:text-mirai-400"
            >
              Khoá học
            </Link>
            <Link
              href="#pricing"
              className="transition-colors hover:text-mirai-600 dark:hover:text-mirai-400"
            >
              Bảng giá
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="hidden items-center gap-2 rounded-full border border-mirai-200 px-4 py-2 font-medium text-mirai-700 transition-colors hover:bg-mirai-50 dark:border-mirai-800 dark:text-mirai-300 dark:hover:bg-mirai-900/30 sm:inline-flex"
          >
            <LoginIcon fontSize="small" />
            <span>Đăng nhập</span>
          </Link>
          <Link
            href="/courses"
            reloadDocument
            className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-mirai-600 to-mirai-700 px-5 py-2 text-sm font-medium text-white shadow-md shadow-mirai-500/20 transition-all hover:from-mirai-700 hover:to-mirai-800"
          >
            Bắt đầu miễn phí
          </Link>
          {/* Mobile menu could go here */}
          <button className="flex h-10 w-10 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800 md:hidden">
            <MenuIcon />
          </button>
        </div>
      </div>
    </header>
  );
}
