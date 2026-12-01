import { AttendanceManager } from "@/components/admin/AttendanceManager";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminAttendancePage() {
  const classrooms = await prisma.classroom.findMany({
    orderBy: [{ academicYear: "desc" }, { name: "asc" }],
    select: { id: true, name: true, academicYear: true },
  });

  return <AttendanceManager classrooms={classrooms} />;
}
