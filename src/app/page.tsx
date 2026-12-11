import { auth } from "@/auth";
import { PublicClassroomView } from "@/components/public/PublicClassroomView";
import type {
  AttendanceSessionSummary,
  AttendanceSummaryRow,
} from "@/lib/attendance";
import {
  getPublicOverviewData,
  type PublicDocumentItem,
} from "@/lib/public-overview";
import type { SanitizedPublicStudent } from "@/lib/ranking";
import { isAdminRole } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await auth();
  const isAdmin = isAdminRole(session?.user?.role);

  let classrooms: Array<{
    id: string;
    name: string;
    academicYear: string;
    description: string | null;
    _count: { students: number };
  }> = [];
  let students: SanitizedPublicStudent[] = [];
  let documents: PublicDocumentItem[] = [];
  let attendanceSummary: AttendanceSummaryRow[] = [];
  let attendanceSessions: AttendanceSessionSummary[] = [];
  let hideSensitive = false;
  let showAttendance = false;
  let dbError = false;

  try {
    const overview = await getPublicOverviewData(isAdmin);
    classrooms = overview.classrooms;
    students = overview.students;
    documents = overview.documents;
    attendanceSummary = overview.attendanceSummary;
    attendanceSessions = overview.attendanceSessions;
    hideSensitive = overview.hideSensitive;
    showAttendance = overview.showAttendance;
  } catch (error) {
    console.error("HomePage DB error:", error);
    dbError = true;
  }

  return (
    <PublicClassroomView
      classrooms={classrooms}
      students={students}
      documents={documents}
      attendanceSummary={attendanceSummary}
      attendanceSessions={attendanceSessions}
      hideSensitive={hideSensitive}
      showAttendance={showAttendance}
      dbError={dbError}
      user={
        session?.user
          ? {
              name: session.user.name,
              email: session.user.email,
              role: session.user.role,
            }
          : null
      }
    />
  );
}
