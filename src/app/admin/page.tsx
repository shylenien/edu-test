import { ClassroomsManager } from "@/components/admin/ClassroomsManager";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const classrooms = await prisma.classroom.findMany({
    orderBy: [{ academicYear: "desc" }, { name: "asc" }],
    include: {
      _count: { select: { students: true, attendanceSessions: true } },
    },
  });

  return <ClassroomsManager initialClassrooms={classrooms} />;
}
