import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { type AttendanceStatusValue } from "@/lib/ranking";
import { requireAdmin } from "@/lib/rbac";

export const dynamic = "force-dynamic";

function normalizeDateOnly(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0));
}

export async function GET(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const { searchParams } = new URL(request.url);
  const classroomId = searchParams.get("classroomId");
  const dateStr = searchParams.get("date");

  if (!classroomId || !dateStr) {
    return NextResponse.json(
      { error: "Thiếu classroomId hoặc date." },
      { status: 400 }
    );
  }

  const targetDate = normalizeDateOnly(dateStr);

  const [students, session] = await Promise.all([
    prisma.student.findMany({
      where: { classroomId },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, gender: true },
    }),
    prisma.attendanceSession.findUnique({
      where: {
        classroomId_date: { classroomId, date: targetDate },
      },
      include: {
        records: true,
      },
    }),
  ]);

  const recordMap = new Map(
    (session?.records ?? []).map((r) => [r.studentId, r])
  );

  const items = students.map((student) => {
    const existing = recordMap.get(student.id);
    return {
      studentId: student.id,
      fullName: student.fullName,
      gender: student.gender,
      status: existing?.status ?? ("PRESENT" as AttendanceStatusValue),
      note: existing?.note ?? "",
    };
  });

  return NextResponse.json({
    sessionId: session?.id ?? null,
    title: session?.title ?? "",
    items,
  });
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  try {
    const body = (await request.json()) as {
      classroomId?: string;
      date?: string;
      title?: string;
      records?: Array<{
        studentId: string;
        status: AttendanceStatusValue;
        note?: string;
      }>;
    };

    if (!body.classroomId || !body.date || !Array.isArray(body.records)) {
      return NextResponse.json(
        { error: "Dữ liệu điểm danh không hợp lệ." },
        { status: 400 }
      );
    }

    const targetDate = normalizeDateOnly(body.date);

    const session = await prisma.attendanceSession.upsert({
      where: {
        classroomId_date: {
          classroomId: body.classroomId,
          date: targetDate,
        },
      },
      update: {
        title: body.title?.trim() || null,
      },
      create: {
        classroomId: body.classroomId,
        date: targetDate,
        title: body.title?.trim() || null,
      },
    });

    await prisma.$transaction(
      body.records.map((rec) =>
        prisma.attendanceRecord.upsert({
          where: {
            sessionId_studentId: {
              sessionId: session.id,
              studentId: rec.studentId,
            },
          },
          update: {
            status: rec.status,
            note: rec.note?.trim() || null,
          },
          create: {
            sessionId: session.id,
            studentId: rec.studentId,
            status: rec.status,
            note: rec.note?.trim() || null,
          },
        })
      )
    );

    return NextResponse.json({ success: true, sessionId: session.id });
  } catch (error) {
    console.error("Save attendance error:", error);
    return NextResponse.json(
      { error: "Không thể lưu điểm danh." },
      { status: 400 }
    );
  }
}
