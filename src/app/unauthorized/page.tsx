import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { signOutUser } from "@/app/actions/auth";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Không có quyền truy cập
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Tài khoản của bạn chỉ có quyền <strong>Người xem (Viewer)</strong> và không được phép vào khu vực quản trị.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Về trang xem công khai
          </Link>
          <form action={signOutUser}>
            <button
              type="submit"
              className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Đăng xuất
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
