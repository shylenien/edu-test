import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { exportStudentsToXlsxBuffer } from "@/lib/excel";
import type { AcademicRankValue, GenderValue } from "@/lib/ranking";
import { requireAdmin } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const { searchParams } = new URL(request.url);
  const classroomId = searchParams.get("classroomId") || undefined;

  const students = await prisma.student.findMany({
    where: classroomId ? { classroomId } : undefined,
    orderBy: [{ classroom: { name: "asc" } }, { fullName: "asc" }],
    include: {
      classroom: { select: { name: true } },
    },
  });

  const buffer = exportStudentsToXlsxBuffer(
    students.map((s) => ({
      fullName: s.fullName,
      birthYear: s.birthYear,
      birthPlace: s.birthPlace,
      gender: s.gender as GenderValue,
      mathScore: s.mathScore,
      literatureScore: s.literatureScore,
      englishScore: s.englishScore,
      averageScore: s.averageScore,
      rank: s.rank as AcademicRankValue,
      note: s.note,
      classroomName: s.classroom.name,
    }))
  );

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="danh-sach-hoc-sinh.xlsx"',
    },
  });
}
