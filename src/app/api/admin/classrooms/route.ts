import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const classrooms = await prisma.classroom.findMany({
    orderBy: [{ academicYear: "desc" }, { name: "asc" }],
    include: { _count: { select: { students: true, attendanceSessions: true } } },
  });

  return NextResponse.json({ classrooms });
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  try {
    const body = (await request.json()) as {
      name?: string;
      academicYear?: string;
      description?: string;
    };

    const name = body.name?.trim();
    const academicYear = body.academicYear?.trim() || "2026-2027";
    if (!name) {
      return NextResponse.json(
        { error: "Tên lớp không được để trống." },
        { status: 400 }
      );
    }

    const classroom = await prisma.classroom.create({
      data: {
        name,
        academicYear,
        description: body.description?.trim() || null,
      },
    });

    return NextResponse.json({ classroom }, { status: 201 });
  } catch (error) {
    console.error("Create classroom error:", error);
    return NextResponse.json(
      { error: "Không thể tạo lớp học (có thể tên lớp đã tồn tại trong năm học)." },
      { status: 400 }
    );
  }
}
