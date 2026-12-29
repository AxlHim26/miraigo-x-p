import AdminSidebar from "@/components/layout/admin-sidebar";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-shell lg:flex">
      <AdminSidebar />
      <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 space-y-5 px-4 pb-10 pt-5 sm:space-y-6 sm:p-8 xl:p-10">
        {children}
      </main>
    </div>
  );
}
