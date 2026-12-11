"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Lock,
  LogIn,
  LogOut,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { RankBadge } from "@/components/RankBadge";
import { signInWithSSO, signOutUser } from "@/app/actions/auth";
import type {
  AttendanceSessionSummary,
  AttendanceSummaryRow,
} from "@/lib/attendance";
import { getDriveDownloadUrl } from "@/lib/drive";
import type { PublicDocumentItem } from "@/lib/public-overview";
import {
  GENDER_LABELS,
  RANK_LABELS,
  computeStudentStats,
  type AcademicRankValue,
  type GenderValue,
  type SanitizedPublicStudent,
} from "@/lib/ranking";

interface ClassroomItem {
  id: string;
  name: string;
  academicYear: string;
  description: string | null;
  _count: { students: number };
}

interface PublicClassroomViewProps {
  classrooms: ClassroomItem[];
  students: SanitizedPublicStudent[];
  documents: PublicDocumentItem[];
  attendanceSummary: AttendanceSummaryRow[];
  attendanceSessions: AttendanceSessionSummary[];
  hideSensitive: boolean;
  showAttendance: boolean;
  user: {
    name?: string | null;
    email?: string | null;
    role: "ADMIN" | "VIEWER";
  } | null;
  dbError?: boolean;
}

export function PublicClassroomView({
  classrooms,
  students,
  documents,
  attendanceSummary,
  attendanceSessions,
  hideSensitive,
  showAttendance,
  user,
  dbError = false,
}: PublicClassroomViewProps) {
  const [activeTab, setActiveTab] = useState<
    "students" | "documents" | "attendance"
  >("students");
  const [selectedClassroom, setSelectedClassroom] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [genderFilter, setGenderFilter] = useState<string>("ALL");
  const [rankFilter, setRankFilter] = useState<string>("ALL");

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClassroom !== "ALL" && s.classroomId !== selectedClassroom) {
        return false;
      }
      if (genderFilter !== "ALL" && s.gender !== genderFilter) {
        return false;
      }
      if (rankFilter !== "ALL" && s.rank !== rankFilter) {
        return false;
      }
      if (q && !s.fullName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [students, selectedClassroom, genderFilter, rankFilter, searchQuery]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((d) => {
      if (
        selectedClassroom !== "ALL" &&
        d.classroomId !== null &&
        d.classroomId !== selectedClassroom
      ) {
        return false;
      }
      if (
        q &&
        !d.title.toLowerCase().includes(q) &&
        !(d.description ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [documents, selectedClassroom, searchQuery]);

  const filteredAttendanceSummary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attendanceSummary.filter((row) => {
      if (selectedClassroom !== "ALL" && row.classroomId !== selectedClassroom) {
        return false;
      }
      if (q && !row.fullName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [attendanceSummary, selectedClassroom, searchQuery]);

  const filteredSessions = useMemo(() => {
    if (selectedClassroom === "ALL") return attendanceSessions;
    return attendanceSessions.filter(
      (s) => s.classroomId === selectedClassroom
    );
  }, [attendanceSessions, selectedClassroom]);

  const stats = useMemo(
    () => computeStudentStats(filteredStudents),
    [filteredStudents]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                EduClass — Quản lý Lớp học
              </h1>
              <p className="text-xs text-slate-500">
                Chế độ công khai (Chỉ đọc) • Đăng nhập SSO để quản trị
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden text-sm text-slate-600 sm:inline">
                  Xin chào, <strong>{user.name ?? user.email}</strong>
                </span>
                {user.role === "ADMIN" ? (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Vào Quản trị
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                    <Lock className="h-3.5 w-3.5" />
                    Tài khoản Viewer
                  </span>
                )}
                <form
                  action={async () => {
                    await signOutUser();
                  }}
                >
                  <button
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </button>
                </form>
              </>
            ) : (
              <form
                action={async () => {
                  await signInWithSSO("/admin");
                }}
              >
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
                >
                  <LogIn className="h-4 w-4" />
                  Đăng nhập Admin (SSO)
                </button>
              </form>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {dbError && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <strong>Chưa kết nối được cơ sở dữ liệu PostgreSQL.</strong> Hãy chạy{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5">
              docker compose up -d
            </code>{" "}
            và{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5">
              npx prisma migrate dev
            </code>{" "}
            để khởi tạo dữ liệu.
          </div>
        )}

        {hideSensitive && (
          <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
            <Lock className="h-4 w-4 shrink-0" />
            <span>
              Quản trị viên đang bật chế độ bảo vệ thông tin cá nhân: <strong>Năm sinh</strong> và{" "}
              <strong>Nơi sinh</strong> được ẩn đối với người xem chưa đăng nhập.
            </span>
          </div>
        )}

        {/* Stats */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Tổng sĩ số</span>
              <Users className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{stats.total}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Nam / Nữ</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats.male} / {stats.female}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <p className="text-xs text-emerald-700">Giỏi</p>
            <p className="mt-2 text-2xl font-bold text-emerald-800">{stats.gioi}</p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
            <p className="text-xs text-sky-700">Khá</p>
            <p className="mt-2 text-2xl font-bold text-sky-800">{stats.kha}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <p className="text-xs text-amber-700">Trung bình</p>
            <p className="mt-2 text-2xl font-bold text-amber-800">{stats.trungBinh}</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
            <p className="text-xs text-rose-700">Yếu</p>
            <p className="mt-2 text-2xl font-bold text-rose-800">{stats.yeu}</p>
          </div>
        </section>

        {/* Filters */}
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm theo họ tên..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <select
              value={selectedClassroom}
              onChange={(e) => setSelectedClassroom(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="ALL">Tất cả các lớp ({students.length})</option>
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  Lớp {c.name} ({c.academicYear}) - {c._count.students} HS
                </option>
              ))}
            </select>

            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="ALL">Tất cả giới tính</option>
              {(Object.keys(GENDER_LABELS) as GenderValue[]).map((g) => (
                <option key={g} value={g}>
                  {GENDER_LABELS[g]}
                </option>
              ))}
            </select>

            <select
              value={rankFilter}
              onChange={(e) => setRankFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="ALL">Tất cả xếp loại</option>
              {(Object.keys(RANK_LABELS) as AcademicRankValue[]).map((r) => (
                <option key={r} value={r}>
                  {RANK_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab("students")}
            className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === "students"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users className="h-4 w-4" />
            Danh sách học sinh ({filteredStudents.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("documents")}
            className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === "documents"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="h-4 w-4" />
            Tài liệu lớp học ({filteredDocuments.length})
          </button>
          {showAttendance && (
            <button
              type="button"
              onClick={() => setActiveTab("attendance")}
              className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === "attendance"
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <CalendarCheck className="h-4 w-4" />
              Chuyên cần / Điểm danh ({filteredSessions.length} buổi)
            </button>
          )}
        </div>

        {/* Read-only Student Table, Documents, or Attendance */}
        {activeTab === "students" ? (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">STT</th>
                  <th className="px-4 py-3">Lớp</th>
                  <th className="px-4 py-3">Họ tên</th>
                  <th className="px-4 py-3">Năm sinh</th>
                  <th className="px-4 py-3">Nơi sinh</th>
                  <th className="px-4 py-3">Giới tính</th>
                  <th className="px-4 py-3">Toán</th>
                  <th className="px-4 py-3">Văn</th>
                  <th className="px-4 py-3">Anh</th>
                  <th className="px-4 py-3">Điểm TK</th>
                  <th className="px-4 py-3">Xếp loại</th>
                  <th className="px-4 py-3">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      Không có học sinh nào phù hợp với bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, index) => (
                    <tr key={student.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {student.classroom?.name ?? "-"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {student.fullName}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {student.birthYear ?? (
                          <span className="italic text-slate-400">Đã ẩn</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {student.birthPlace ?? (
                          <span className="italic text-slate-400">Đã ẩn</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {GENDER_LABELS[student.gender]}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {student.mathScore !== null
                          ? student.mathScore.toFixed(1)
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {student.literatureScore !== null
                          ? student.literatureScore.toFixed(1)
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {student.englishScore !== null
                          ? student.englishScore.toFixed(1)
                          : "-"}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {student.averageScore !== null
                          ? student.averageScore.toFixed(2)
                          : "-"}
                      </td>
                      <td className="px-4 py-3">
                        <RankBadge rank={student.rank} />
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {student.note ?? "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
        ) : activeTab === "documents" ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredDocuments.length === 0 ? (
            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Chưa có tài liệu nào cho lớp học hoặc bộ lọc hiện tại.
            </div>
          ) : (
            filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">
                        {doc.title}
                      </h3>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {doc.classroom ? `Lớp ${doc.classroom.name}` : "Chung"}
                      </span>
                    </div>
                    {doc.description && (
                      <p className="mt-1 text-sm text-slate-500">
                        {doc.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <a
                    href={getDriveDownloadUrl(doc.driveUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Tải về
                  </a>
                  <a
                    href={doc.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Mở trên Drive
                  </a>
                </div>
              </div>
            ))
          )}
        </section>
        ) : (
        <section className="space-y-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-800">
                Tổng hợp chuyên cần theo học sinh
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3">STT</th>
                    <th className="px-4 py-3">Lớp</th>
                    <th className="px-4 py-3">Họ tên</th>
                    <th className="px-4 py-3">Tổng buổi</th>
                    <th className="px-4 py-3">Có mặt</th>
                    <th className="px-4 py-3">Đi muộn</th>
                    <th className="px-4 py-3">Vắng (P/KP)</th>
                    <th className="px-4 py-3">Tỷ lệ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredAttendanceSummary.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Chưa có dữ liệu điểm danh.
                      </td>
                    </tr>
                  ) : (
                    filteredAttendanceSummary.map((row, index) => (
                      <tr key={row.studentId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {row.classroomName}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {row.fullName}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {row.totalSessions}
                        </td>
                        <td className="px-4 py-3 font-medium text-emerald-700">
                          {row.present}
                        </td>
                        <td className="px-4 py-3 font-medium text-amber-700">
                          {row.late}
                        </td>
                        <td className="px-4 py-3 text-rose-700">
                          {row.excused} / {row.unexcused}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              row.attendanceRate >= 90
                                ? "bg-emerald-100 text-emerald-800"
                                : row.attendanceRate >= 75
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {row.attendanceRate}%
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {filteredSessions.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                <h2 className="text-sm font-semibold text-slate-800">
                  Các buổi điểm danh gần đây
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Ngày</th>
                      <th className="px-4 py-3">Lớp</th>
                      <th className="px-4 py-3">Buổi học</th>
                      <th className="px-4 py-3">Có mặt</th>
                      <th className="px-4 py-3">Muộn</th>
                      <th className="px-4 py-3">Vắng (P/KP)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSessions.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {s.date}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {s.classroomName}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {s.title ?? "-"}
                        </td>
                        <td className="px-4 py-3 font-medium text-emerald-700">
                          {s.present}
                        </td>
                        <td className="px-4 py-3 font-medium text-amber-700">
                          {s.late}
                        </td>
                        <td className="px-4 py-3 text-rose-700">
                          {s.excused} / {s.unexcused}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
        )}
      </main>
    </div>
  );
}
