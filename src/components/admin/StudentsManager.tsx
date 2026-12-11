"use client";

import { useMemo, useState } from "react";
import { Download, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { RankBadge } from "@/components/RankBadge";
import {
  GENDER_LABELS,
  RANK_LABELS,
  calculateRank,
  computeAverageScore,
  normalizeScore,
  type AcademicRankValue,
  type GenderValue,
  type RankThresholds,
} from "@/lib/ranking";

interface ClassroomOption {
  id: string;
  name: string;
  academicYear: string;
}

export interface AdminStudentItem {
  id: string;
  classroomId: string;
  fullName: string;
  birthYear: number;
  birthPlace: string;
  gender: GenderValue;
  mathScore: number | null;
  literatureScore: number | null;
  englishScore: number | null;
  averageScore: number | null;
  rank: AcademicRankValue;
  isRankOverridden: boolean;
  note: string | null;
  classroom: ClassroomOption;
}

export function StudentsManager({
  initialStudents,
  classrooms,
  thresholds,
}: {
  initialStudents: AdminStudentItem[];
  classrooms: ClassroomOption[];
  thresholds: RankThresholds;
}) {
  const [students, setStudents] = useState<AdminStudentItem[]>(initialStudents);
  const [filterClassroom, setFilterClassroom] = useState<string>("ALL");

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [classroomId, setClassroomId] = useState<string>(classrooms[0]?.id ?? "");
  const [fullName, setFullName] = useState("");
  const [birthYear, setBirthYear] = useState("2011");
  const [birthPlace, setBirthPlace] = useState("");
  const [gender, setGender] = useState<GenderValue>("MALE");
  const [mathScore, setMathScore] = useState("");
  const [literatureScore, setLiteratureScore] = useState("");
  const [englishScore, setEnglishScore] = useState("");
  const [averageScore, setAverageScore] = useState("");
  const [isRankOverridden, setIsRankOverridden] = useState(false);
  const [manualRank, setManualRank] = useState<AcademicRankValue>("TRUNG_BINH");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const parsedMath = useMemo(() => normalizeScore(mathScore), [mathScore]);
  const parsedLiterature = useMemo(
    () => normalizeScore(literatureScore),
    [literatureScore]
  );
  const parsedEnglish = useMemo(
    () => normalizeScore(englishScore),
    [englishScore]
  );
  const hasSubjectScore =
    parsedMath !== null || parsedLiterature !== null || parsedEnglish !== null;

  const parsedScore = useMemo(() => {
    return computeAverageScore(
      parsedMath,
      parsedLiterature,
      parsedEnglish,
      normalizeScore(averageScore)
    );
  }, [parsedMath, parsedLiterature, parsedEnglish, averageScore]);

  const previewRank = useMemo(() => {
    if (isRankOverridden) return manualRank;
    return calculateRank(parsedScore, thresholds);
  }, [isRankOverridden, manualRank, parsedScore, thresholds]);

  const filteredStudents = useMemo(() => {
    if (filterClassroom === "ALL") return students;
    return students.filter((s) => s.classroomId === filterClassroom);
  }, [students, filterClassroom]);

  async function refresh() {
    const res = await fetch("/api/admin/students");
    if (res.ok) {
      const data = (await res.json()) as { students: AdminStudentItem[] };
      setStudents(data.students);
    }
  }

  function resetForm() {
    setEditingId(null);
    setFullName("");
    setBirthYear("2011");
    setBirthPlace("");
    setGender("MALE");
    setMathScore("");
    setLiteratureScore("");
    setEnglishScore("");
    setAverageScore("");
    setIsRankOverridden(false);
    setManualRank("TRUNG_BINH");
    setNote("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const url = editingId
        ? `/api/admin/students/${editingId}`
        : "/api/admin/students";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classroomId,
          fullName,
          birthYear: Number(birthYear),
          birthPlace,
          gender,
          mathScore: parsedMath,
          literatureScore: parsedLiterature,
          englishScore: parsedEnglish,
          averageScore: parsedScore,
          isRankOverridden,
          rank: previewRank,
          note,
        }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Không thể lưu học sinh.");
        return;
      }

      setMessage(editingId ? "Đã cập nhật học sinh." : "Đã thêm học sinh mới.");
      resetForm();
      await refresh();
    } finally {
      setLoading(false);
    }
  }

  function startEdit(s: AdminStudentItem) {
    setEditingId(s.id);
    setClassroomId(s.classroomId);
    setFullName(s.fullName);
    setBirthYear(String(s.birthYear));
    setBirthPlace(s.birthPlace);
    setGender(s.gender);
    setMathScore(s.mathScore !== null ? String(s.mathScore) : "");
    setLiteratureScore(
      s.literatureScore !== null ? String(s.literatureScore) : ""
    );
    setEnglishScore(s.englishScore !== null ? String(s.englishScore) : "");
    setAverageScore(s.averageScore !== null ? String(s.averageScore) : "");
    setIsRankOverridden(s.isRankOverridden);
    setManualRank(s.rank);
    setNote(s.note ?? "");
    setMessage(null);
    setError(null);
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Xóa học sinh "${name}"?`)) return;
    const res = await fetch(`/api/admin/students/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refresh();
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!classroomId) {
      setError("Vui lòng tạo hoặc chọn lớp trước khi import.");
      return;
    }

    setError(null);
    setMessage(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("classroomId", classroomId);

    const res = await fetch("/api/admin/students/import", {
      method: "POST",
      body: formData,
    });
    const data = (await res.json()) as { importedCount?: number; error?: string };
    if (!res.ok) {
      setError(data.error ?? "Import thất bại.");
    } else {
      setMessage(`Đã import thành công ${data.importedCount ?? 0} học sinh.`);
      await refresh();
    }
    e.target.value = "";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quản lý Học sinh & Xếp loại
          </h1>
          <p className="text-sm text-slate-500">
            Nhập điểm tổng kết để tự động tính xếp loại, hoặc chọn chỉnh tay khi cần.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            <Upload className="h-4 w-4" />
            Import Excel
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleImport}
              className="hidden"
            />
          </label>

          <a
            href={
              filterClassroom === "ALL"
                ? "/api/admin/students/export"
                : `/api/admin/students/export?classroomId=${filterClassroom}`
            }
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" />
            Xuất Excel
          </a>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900">
          {editingId ? "Cập nhật thông tin học sinh" : "Thêm học sinh mới"}
        </h2>

        {error && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
        {message && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {message}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Lớp học *
            </label>
            <select
              required
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.academicYear})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Họ tên *
            </label>
            <input
              type="text"
              required
              placeholder="Nguyễn Văn A"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Năm sinh *
            </label>
            <input
              type="number"
              required
              min={1980}
              max={2025}
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Nơi sinh *
            </label>
            <input
              type="text"
              required
              placeholder="Hà Nội"
              value={birthPlace}
              onChange={(e) => setBirthPlace(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Giới tính
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as GenderValue)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {(Object.keys(GENDER_LABELS) as GenderValue[]).map((g) => (
                <option key={g} value={g}>
                  {GENDER_LABELS[g]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Điểm Toán (0 - 10)
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={10}
              placeholder="Ví dụ: 8.5"
              value={mathScore}
              onChange={(e) => setMathScore(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Điểm Văn (0 - 10)
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={10}
              placeholder="Ví dụ: 8.0"
              value={literatureScore}
              onChange={(e) => setLiteratureScore(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Điểm Anh (0 - 10)
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={10}
              placeholder="Ví dụ: 8.5"
              value={englishScore}
              onChange={(e) => setEnglishScore(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Điểm tổng kết {hasSubjectScore ? "(tự tính)" : "(0 - 10)"}
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={10}
              disabled={hasSubjectScore}
              placeholder="Tự tính từ Toán, Văn, Anh"
              value={
                hasSubjectScore
                  ? parsedScore !== null
                    ? parsedScore.toFixed(2)
                    : ""
                  : averageScore
              }
              onChange={(e) => setAverageScore(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Xếp loại (tự tính / chỉnh tay)
            </label>
            <div className="flex items-center gap-2">
              <RankBadge rank={previewRank} />
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={isRankOverridden}
                  onChange={(e) => setIsRankOverridden(e.target.checked)}
                />
                Sửa tay
              </label>
            </div>
            {isRankOverridden && (
              <select
                value={manualRank}
                onChange={(e) =>
                  setManualRank(e.target.value as AcademicRankValue)
                }
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              >
                {(Object.keys(RANK_LABELS) as AcademicRankValue[]).map((r) => (
                  <option key={r} value={r}>
                    {RANK_LABELS[r]}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Ghi chú nhận xét
            </label>
            <input
              type="text"
              placeholder="Nhận xét học tập..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={loading || classrooms.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {editingId ? "Cập nhật học sinh" : "Thêm học sinh"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
          )}
        </div>
      </form>

      {/* Filter + Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <select
            value={filterClassroom}
            onChange={(e) => setFilterClassroom(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">Tất cả các lớp ({students.length})</option>
            {classrooms.map((c) => (
              <option key={c.id} value={c.id}>
                Lớp {c.name} ({c.academicYear})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                <tr>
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
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      Chưa có học sinh nào.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500">{s.classroom.name}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {s.fullName}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{s.birthYear}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {s.birthPlace}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {GENDER_LABELS[s.gender]}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {s.mathScore !== null ? s.mathScore.toFixed(1) : "-"}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {s.literatureScore !== null
                          ? s.literatureScore.toFixed(1)
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {s.englishScore !== null
                          ? s.englishScore.toFixed(1)
                          : "-"}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {s.averageScore !== null
                          ? s.averageScore.toFixed(2)
                          : "-"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <RankBadge rank={s.rank} />
                          {s.isRankOverridden && (
                            <span className="text-[11px] text-slate-400">
                              (tay)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {s.note ?? "-"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(s)}
                            className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                            title="Sửa"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(s.id, s.fullName)}
                            className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Xóa"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
