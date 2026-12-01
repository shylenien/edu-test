import { NextResponse } from "next/server";
import type { AttendanceSessionSummary } from "@/lib/attendance";
import { prisma } from "@/lib/prisma";
import type { AttendanceStatusValue, GenderValue } from "@/lib/ranking";
import { requireAdmin } from "@/lib/rbac";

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

  const [students, session, pastSessions] = await Promise.all([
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
    prisma.attendanceSession.findMany({
      where: { classroomId },
      orderBy: { date: "desc" },
      take: 20,
      include: {
        classroom: { select: { name: true } },
        records: { select: { status: true } },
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
      gender: student.gender as GenderValue,
      status: (existing?.status ?? "PRESENT") as AttendanceStatusValue,
      note: existing?.note ?? "",
    };
  });

  const history: AttendanceSessionSummary[] = pastSessions.map((s) => {
    let present = 0;
    let late = 0;
    let excused = 0;
    let unexcused = 0;
    for (const r of s.records) {
      if (r.status === "PRESENT") present++;
      else if (r.status === "LATE") late++;
      else if (r.status === "EXCUSED") excused++;
      else if (r.status === "UNEXCUSED") unexcused++;
    }
    return {
      id: s.id,
      classroomId: s.classroomId,
      classroomName: s.classroom.name,
      date: s.date.toISOString().slice(0, 10),
      title: s.title,
      present,
      late,
      excused,
      unexcused,
    };
  });

  return NextResponse.json({
    sessionId: session?.id ?? null,
    title: session?.title ?? "",
    items,
    history,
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

export async function DELETE(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) {
    return NextResponse.json({ error: "Thiếu sessionId." }, { status: 400 });
  }

  try {
    await prisma.attendanceSession.delete({ where: { id: sessionId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete attendance session error:", error);
    return NextResponse.json(
      { error: "Không thể xóa buổi điểm danh." },
      { status: 400 }
    );
  }
}
