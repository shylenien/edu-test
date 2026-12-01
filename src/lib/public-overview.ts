import {
  buildAttendanceSummary,
  type AttendanceSessionSummary,
  type AttendanceSummaryRow,
} from "@/lib/attendance";
import { prisma } from "@/lib/prisma";
import {
  computeStudentStats,
  sanitizeStudentForPublic,
  type AcademicRankValue,
  type GenderValue,
} from "@/lib/ranking";
import { getSystemSettings } from "@/lib/settings";

export interface PublicDocumentItem {
  id: string;
  classroomId: string | null;
  title: string;
  description: string | null;
  driveUrl: string;
  isPublic: boolean;
  createdAt: string;
  classroom: { id: string; name: string; academicYear: string } | null;
}

export async function getPublicOverviewData(
  isAdmin: boolean,
  classroomId?: string
) {
  const settings = await getSystemSettings();
  const showAttendance = isAdmin || settings.showAttendanceForPublic;

  const [classrooms, students, documents, attendanceRecords, attendanceSessions] =
    await Promise.all([
      prisma.classroom.findMany({
        orderBy: [{ academicYear: "desc" }, { name: "asc" }],
        include: { _count: { select: { students: true } } },
      }),
      prisma.student.findMany({
        where: classroomId ? { classroomId } : undefined,
        orderBy: [{ fullName: "asc" }],
        include: {
          classroom: { select: { id: true, name: true, academicYear: true } },
        },
      }),
      prisma.document.findMany({
        where: {
          ...(isAdmin ? {} : { isPublic: true }),
          ...(classroomId
            ? { OR: [{ classroomId }, { classroomId: null }] }
            : {}),
        },
        orderBy: [{ createdAt: "desc" }],
        include: {
          classroom: { select: { id: true, name: true, academicYear: true } },
        },
      }),
      showAttendance
        ? prisma.attendanceRecord.findMany({
            where: classroomId ? { session: { classroomId } } : undefined,
            select: { studentId: true, status: true },
          })
        : Promise.resolve([]),
      showAttendance
        ? prisma.attendanceSession.findMany({
            where: classroomId ? { classroomId } : undefined,
            orderBy: { date: "desc" },
            take: 15,
            include: {
              classroom: { select: { name: true } },
              records: { select: { status: true } },
            },
          })
        : Promise.resolve([]),
    ]);

  const hideSensitive = !isAdmin && settings.hideSensitiveForPublic;

  const sanitizedStudents = students.map((student) =>
    sanitizeStudentForPublic(
      {
        ...student,
        gender: student.gender as GenderValue,
        rank: student.rank as AcademicRankValue,
      },
      hideSensitive
    )
  );

  const publicDocuments: PublicDocumentItem[] = documents.map((doc) => ({
    id: doc.id,
    classroomId: doc.classroomId,
    title: doc.title,
    description: doc.description,
    driveUrl: doc.driveUrl,
    isPublic: doc.isPublic,
    createdAt: doc.createdAt.toISOString(),
    classroom: doc.classroom,
  }));

  const attendanceSummary: AttendanceSummaryRow[] = showAttendance
    ? buildAttendanceSummary(students, attendanceRecords)
    : [];

  const recentSessions: AttendanceSessionSummary[] = showAttendance
    ? attendanceSessions.map((s) => {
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
      })
    : [];

  return {
    hideSensitive,
    showAttendance,
    classrooms,
    students: sanitizedStudents,
    documents: publicDocuments,
    attendanceSummary,
    attendanceSessions: recentSessions,
    stats: computeStudentStats(sanitizedStudents),
  };
}
