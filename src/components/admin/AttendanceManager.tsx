"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import {
  ATTENDANCE_LABELS,
  GENDER_LABELS,
  type AttendanceStatusValue,
  type GenderValue,
} from "@/lib/ranking";

interface ClassroomOption {
  id: string;
  name: string;
  academicYear: string;
}

interface AttendanceItem {
  studentId: string;
  fullName: string;
  gender: GenderValue;
  status: AttendanceStatusValue;
  note: string;
}

export function AttendanceManager({
  classrooms,
}: {
  classrooms: ClassroomOption[];
}) {
  const [classroomId, setClassroomId] = useState(classrooms[0]?.id ?? "");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState("");
  const [items, setItems] = useState<AttendanceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!classroomId || !date) return;
    let cancelled = false;

    fetch(
      `/api/admin/attendance?classroomId=${encodeURIComponent(classroomId)}&date=${encodeURIComponent(date)}`
    )
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          title: string;
          items: AttendanceItem[];
        };
        if (!cancelled) {
          setTitle(data.title ?? "");
          setItems(data.items ?? []);
          setMessage(null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [classroomId, date]);

  function updateItem(
    studentId: string,
    patch: Partial<Pick<AttendanceItem, "status" | "note">>
  ) {
    setItems((prev) =>
      prev.map((item) =>
        item.studentId === studentId ? { ...item, ...patch } : item
      )
    );
  }

  async function handleSave() {
    if (!classroomId || !date) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classroomId,
          date,
          title,
          records: items.map((i) => ({
            studentId: i.studentId,
            status: i.status,
            note: i.note,
          })),
        }),
      });
      if (res.ok) {
        setMessage("Đã lưu điểm danh thành công.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Điểm danh theo buổi</h1>
        <p className="text-sm text-slate-500">
          Chọn lớp và ngày học để ghi nhận chuyên cần của từng học sinh.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Lớp học
          </label>
          <select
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
            Ngày điểm danh
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Nội dung buổi học (tùy chọn)
          </label>
          <input
            type="text"
            placeholder="Ví dụ: Buổi sáng thứ 2"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">STT</th>
              <th className="px-4 py-3">Họ tên</th>
              <th className="px-4 py-3">Giới tính</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Ghi chú</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Đang tải danh sách...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Lớp này chưa có học sinh nào.
                </td>
              </tr>
            ) : (
              items.map((item, idx) => (
                <tr key={item.studentId}>
                  <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {item.fullName}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {GENDER_LABELS[item.gender]}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        updateItem(item.studentId, {
                          status: e.target.value as AttendanceStatusValue,
                        })
                      }
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    >
                      {(
                        Object.keys(ATTENDANCE_LABELS) as AttendanceStatusValue[]
                      ).map((st) => (
                        <option key={st} value={st}>
                          {ATTENDANCE_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      placeholder="Lý do vắng / ghi chú..."
                      value={item.note}
                      onChange={(e) =>
                        updateItem(item.studentId, { note: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {items.length > 0 && (
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Đang lưu..." : "Lưu điểm danh"}
        </button>
      )}
    </div>
  );
}
