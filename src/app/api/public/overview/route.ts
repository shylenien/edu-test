import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPublicOverviewData } from "@/lib/public-overview";
import { isAdminRole } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const classroomId = searchParams.get("classroomId") || undefined;

    const session = await auth();
    const overview = await getPublicOverviewData(
      isAdminRole(session?.user?.role),
      classroomId
    );

    return NextResponse.json(overview);
  } catch (error) {
    console.error("Error fetching public overview:", error);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu lớp học." },
      { status: 500 }
    );
  }
}
