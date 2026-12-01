import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from "lucide-react";
import { auth } from "@/auth";
import { signOutUser } from "@/app/actions/auth";
import { isAdminRole } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/admin");
  }
  if (!isAdminRole(session.user.role)) {
    redirect("/unauthorized");
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row">
      <aside className="w-full border-b border-slate-200 bg-white md:w-64 md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">EduClass Admin</p>
            <p className="text-xs text-slate-500">Auth0 SSO</p>
          </div>
        </div>

        <nav className="space-y-1 p-3 text-sm">
          <Link
            href="/admin"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
          >
            <LayoutDashboard className="h-4 w-4 text-slate-500" />
            Lớp học
          </Link>
          <Link
            href="/admin/students"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
          >
            <Users className="h-4 w-4 text-slate-500" />
            Học sinh & Xếp loại
          </Link>
          <Link
            href="/admin/attendance"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
          >
            <CalendarCheck className="h-4 w-4 text-slate-500" />
            Điểm danh
          </Link>
          <Link
            href="/admin/documents"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
          >
            <FileText className="h-4 w-4 text-slate-500" />
            Tài liệu (Drive)
          </Link>
          <Link
            href="/admin/settings"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
          >
            <Settings className="h-4 w-4 text-slate-500" />
            Cài đặt
          </Link>
        </nav>

        <div className="border-t border-slate-200 p-3 space-y-2 text-sm">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-4 w-4" />
            Trang công khai (Viewer)
          </Link>
          <form action={signOutUser}>
            <button
              type="submit"
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất ({session.user.name ?? "Admin"})
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
