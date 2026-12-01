import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isAdminRole } from "@/lib/roles";

export { isAdminRole };

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) {
    return {
      authorized: false as const,
      response: NextResponse.json(
        { error: "Chưa đăng nhập. Vui lòng đăng nhập qua SSO." },
        { status: 401 }
      ),
    };
  }

  if (!isAdminRole(session.user.role)) {
    return {
      authorized: false as const,
      response: NextResponse.json(
        { error: "Bạn không có quyền quản trị viên (Admin)." },
        { status: 403 }
      ),
    };
  }

  return {
    authorized: true as const,
    session,
  };
}
