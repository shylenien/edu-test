import { describe, expect, it } from "vitest";
import { buildAttendanceSummary } from "@/lib/attendance";

describe("buildAttendanceSummary", () => {
  it("computes per-student attendance counts and attendanceRate", () => {
    const students = [
      {
        id: "s1",
        fullName: "Nguyễn Minh Anh",
        classroomId: "c1",
        classroom: { name: "10A1" },
      },
      {
        id: "s2",
        fullName: "Trần Quốc Bảo",
        classroomId: "c1",
        classroom: { name: "10A1" },
      },
    ];

    const records = [
      { studentId: "s1", status: "PRESENT" },
      { studentId: "s1", status: "LATE" },
      { studentId: "s1", status: "EXCUSED" },
      { studentId: "s1", status: "UNEXCUSED" },
    ];

    const result = buildAttendanceSummary(students, records);
    expect(result[0]).toMatchObject({
      studentId: "s1",
      totalSessions: 4,
      present: 1,
      late: 1,
      excused: 1,
      unexcused: 1,
      attendanceRate: 50,
    });
    expect(result[1]).toMatchObject({
      studentId: "s2",
      totalSessions: 0,
      attendanceRate: 100,
    });
  });
});
