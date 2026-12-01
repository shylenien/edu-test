"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

export interface AdminClassroomItem {
  id: string;
  name: string;
  academicYear: string;
  description: string | null;
  _count: { students: number; attendanceSessions: number };
}

export function ClassroomsManager({
  initialClassrooms,
}: {
  initialClassrooms: AdminClassroomItem[];
}) {
  const [classrooms, setClassrooms] =
    useState<AdminClassroomItem[]>(initialClassrooms);
  const [name, setName] = useState("");
  const [academicYear, setAcademicYear] = useState("2026-2027");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    const res = await fetch("/api/admin/classrooms");
    if (res.ok) {
      const data = (await res.json()) as { classrooms: AdminClassroomItem[] };
      setClassrooms(data.classrooms);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const url = editingId
        ? `/api/admin/classrooms/${editingId}`
        : "/api/admin/classrooms";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, academicYear, description }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Có lỗi xảy ra.");
        return;
      }

      setName("");
      setDescription("");
      setEditingId(null);
      await refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string, className: string) {
    if (!confirm(`Xóa lớp "${className}"? Toàn bộ học sinh trong lớp cũng sẽ bị xóa.`)) {
      return;
    }
    const res = await fetch(`/api/admin/classrooms/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await refresh();
    }
  }

  function startEdit(c: AdminClassroomItem) {
    setEditingId(c.id);
    setName(c.name);
    setAcademicYear(c.academicYear);
    setDescription(c.description ?? "");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Quản lý Lớp học</h1>
        <p className="text-sm text-slate-500">
          Tạo và quản lý danh sách các lớp học trong hệ thống.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900">
          {editingId ? "Chỉnh sửa lớp học" : "Thêm lớp học mới"}
        </h2>
        {error && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Tên lớp *
            </label>
            <input
              type="text"
              required
              placeholder="Ví dụ: 10A1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Năm học *
            </label>
            <input
              type="text"
              required
              placeholder="2026-2027"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Mô tả
            </label>
            <input
              type="text"
              placeholder="Ghi chú về lớp..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {editingId ? "Lưu thay đổi" : "Thêm lớp học"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName("");
                setDescription("");
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
          )}
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Tên lớp</th>
              <th className="px-4 py-3">Năm học</th>
              <th className="px-4 py-3">Sĩ số</th>
              <th className="px-4 py-3">Buổi điểm danh</th>
              <th className="px-4 py-3">Mô tả</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {classrooms.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Chưa có lớp học nào.
                </td>
              </tr>
            ) : (
              classrooms.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {c.name}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.academicYear}</td>
                  <td className="px-4 py-3 text-slate-700">{c._count.students}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {c._count.attendanceSessions}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {c.description ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(c)}
                        className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                        title="Sửa"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id, c.name)}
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
  );
}
