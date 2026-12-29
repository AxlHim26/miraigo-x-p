import AdminSidebar from "@/components/layout/admin-sidebar";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-shell lg:flex">
      <AdminSidebar />
      <main className="mx-auto min-w-0 max-w-[1440px] flex-1 space-y-6 px-4 py-6 sm:p-8 xl:p-10">
        {children}
      </main>
    </div>
  );
}
