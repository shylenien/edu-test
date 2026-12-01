import type { AttendanceStatusValue } from "@/lib/ranking";

export interface AttendanceSummaryRow {
  studentId: string;
  fullName: string;
  classroomId: string;
  classroomName: string;
  totalSessions: number;
  present: number;
  late: number;
  excused: number;
  unexcused: number;
  attendanceRate: number;
}

export interface AttendanceSessionSummary {
  id: string;
  classroomId: string;
  classroomName: string;
  date: string;
  title: string | null;
  present: number;
  late: number;
  excused: number;
  unexcused: number;
}

export function buildAttendanceSummary(
  students: ReadonlyArray<{
    id: string;
    fullName: string;
    classroomId: string;
    classroom: { name: string };
  }>,
  records: ReadonlyArray<{
    studentId: string;
    status: string;
  }>
): AttendanceSummaryRow[] {
  const countsMap = new Map<
    string,
    { present: number; late: number; excused: number; unexcused: number }
  >();

  for (const rec of records) {
    const entry = countsMap.get(rec.studentId) ?? {
      present: 0,
      late: 0,
      excused: 0,
      unexcused: 0,
    };
    const status = rec.status as AttendanceStatusValue;
    if (status === "PRESENT") entry.present++;
    else if (status === "LATE") entry.late++;
    else if (status === "EXCUSED") entry.excused++;
    else if (status === "UNEXCUSED") entry.unexcused++;
    countsMap.set(rec.studentId, entry);
  }

  return students.map((s) => {
    const counts = countsMap.get(s.id) ?? {
      present: 0,
      late: 0,
      excused: 0,
      unexcused: 0,
    };
    const totalSessions =
      counts.present + counts.late + counts.excused + counts.unexcused;
    const attended = counts.present + counts.late;
    const attendanceRate =
      totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 100;

    return {
      studentId: s.id,
      fullName: s.fullName,
      classroomId: s.classroomId,
      classroomName: s.classroom.name,
      totalSessions,
      ...counts,
      attendanceRate,
    };
  });
}
