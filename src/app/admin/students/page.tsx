import { StudentsManager } from "@/components/admin/StudentsManager";
import { prisma } from "@/lib/prisma";
import type { AcademicRankValue, GenderValue } from "@/lib/ranking";
import { getSystemSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminStudentsPage() {
  const [students, classrooms, settings] = await Promise.all([
    prisma.student.findMany({
      orderBy: [{ classroom: { name: "asc" } }, { fullName: "asc" }],
      include: {
        classroom: { select: { id: true, name: true, academicYear: true } },
      },
    }),
    prisma.classroom.findMany({
      orderBy: [{ academicYear: "desc" }, { name: "asc" }],
      select: { id: true, name: true, academicYear: true },
    }),
    getSystemSettings(),
  ]);

  const typedStudents = students.map((s) => ({
    ...s,
    gender: s.gender as GenderValue,
    rank: s.rank as AcademicRankValue,
  }));

  return (
    <StudentsManager
      initialStudents={typedStudents}
      classrooms={classrooms}
      thresholds={{
        gioiMin: settings.gioiMin,
        khaMin: settings.khaMin,
        tbMin: settings.tbMin,
      }}
    />
  );
}
