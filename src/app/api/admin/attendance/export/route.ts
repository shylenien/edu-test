import { NextResponse } from "next/server";
import { buildAttendanceSummary } from "@/lib/attendance";
import { exportAttendanceToXlsxBuffer } from "@/lib/excel";
import { prisma } from "@/lib/prisma";
import type { AttendanceStatusValue } from "@/lib/ranking";
import { requireAdmin } from "@/lib/rbac";

export async function GET(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const { searchParams } = new URL(request.url);
  const classroomId = searchParams.get("classroomId") || undefined;

  const [students, records] = await Promise.all([
    prisma.student.findMany({
      where: classroomId ? { classroomId } : undefined,
      orderBy: [{ classroom: { name: "asc" } }, { fullName: "asc" }],
      select: {
        id: true,
        fullName: true,
        classroomId: true,
        classroom: { select: { name: true } },
      },
    }),
    prisma.attendanceRecord.findMany({
      where: classroomId ? { session: { classroomId } } : undefined,
      orderBy: [{ session: { date: "desc" } }, { student: { fullName: "asc" } }],
      include: {
        session: {
          select: {
            date: true,
            title: true,
            classroom: { select: { name: true } },
          },
        },
        student: { select: { fullName: true } },
      },
    }),
  ]);

  const summaryRows = buildAttendanceSummary(students, records);
  const detailRows = records.map((r) => ({
    date: r.session.date.toISOString().slice(0, 10),
    title: r.session.title,
    classroomName: r.session.classroom.name,
    studentName: r.student.fullName,
    status: r.status as AttendanceStatusValue,
    note: r.note,
  }));

  const buffer = exportAttendanceToXlsxBuffer(summaryRows, detailRows);

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="bao-cao-diem-danh.xlsx"',
    },
  });
}
