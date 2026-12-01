import Link from "next/link";
import { redirect } from "next/navigation";
import { GraduationCap, LogIn, ShieldCheck } from "lucide-react";
import { auth } from "@/auth";
import { signInWithSSO } from "@/app/actions/auth";
import { isAdminRole } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await auth();
  const params = await searchParams;
  const callbackUrl = params.callbackUrl?.startsWith("/")
    ? params.callbackUrl
    : "/admin";

  if (session?.user) {
    if (isAdminRole(session.user.role)) {
      redirect(callbackUrl);
    }
    redirect("/unauthorized");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-lg shadow-slate-200/50">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-200">
          <GraduationCap className="h-7 w-7" />
        </div>

        <div className="mt-5 text-center">
          <h1 className="text-xl font-bold text-slate-900">
            Đăng nhập Quản trị viên
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Hệ thống quản lý lớp học <strong>EduClass</strong> sử dụng xác thực tập trung Auth0 SSO.
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5 text-xs text-indigo-800 flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600" />
          <span>
            Chỉ tài khoản có quyền <strong>Admin</strong> mới có thể truy cập trang quản trị. Tài khoản thường sẽ giữ ở chế độ xem (Viewer).
          </span>
        </div>

        <form
          action={async () => {
            "use server";
            await signInWithSSO(callbackUrl);
          }}
          className="mt-6"
        >
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
          >
            <LogIn className="h-4 w-4" />
            Tiếp tục với Auth0 SSO
          </button>
        </form>

        <div className="mt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            ← Quay lại trang xem công khai
          </Link>
        </div>
      </div>
    </div>
  );
}
