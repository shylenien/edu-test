"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import type { SystemSettingsDTO } from "@/lib/settings";

export function SettingsManager({
  initialSettings,
}: {
  initialSettings: SystemSettingsDTO;
}) {
  const [hideSensitiveForPublic, setHideSensitiveForPublic] = useState(
    initialSettings.hideSensitiveForPublic
  );
  const [showAttendanceForPublic, setShowAttendanceForPublic] = useState(
    initialSettings.showAttendanceForPublic
  );
  const [gioiMin, setGioiMin] = useState(String(initialSettings.gioiMin));
  const [khaMin, setKhaMin] = useState(String(initialSettings.khaMin));
  const [tbMin, setTbMin] = useState(String(initialSettings.tbMin));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hideSensitiveForPublic,
          showAttendanceForPublic,
          gioiMin: Number(gioiMin),
          khaMin: Number(khaMin),
          tbMin: Number(tbMin),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Không thể lưu cấu hình.");
      } else {
        setMessage(
          "Đã lưu cài đặt và tự động cập nhật lại xếp loại cho các học sinh không sửa tay."
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Cài đặt hệ thống</h1>
        <p className="text-sm text-slate-500">
          Điều chỉnh quyền hiển thị công khai (Viewer) và ngưỡng tính xếp loại học lực.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6"
      >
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

        <div className="space-y-3 border-b border-slate-200 pb-5">
          <h2 className="text-base font-semibold text-slate-900">
            Quyền riêng tư trang công khai (Viewer)
          </h2>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={hideSensitiveForPublic}
              onChange={(e) => setHideSensitiveForPublic(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span className="text-sm text-slate-700">
              <strong>Ẩn Năm sinh và Nơi sinh</strong> đối với người xem chưa đăng nhập Admin.
              Khi bật, Viewer chỉ thấy Họ tên, Giới tính, Điểm và Xếp loại.
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={showAttendanceForPublic}
              onChange={(e) => setShowAttendanceForPublic(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span className="text-sm text-slate-700">
              <strong>Hiển thị tab Điểm danh / Chuyên cần</strong> trên trang công khai cho người xem (Viewer).
            </span>
          </label>
        </div>

        <div className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Ngưỡng điểm tự động xếp loại
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Giỏi (&ge;)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={10}
                value={gioiMin}
                onChange={(e) => setGioiMin(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Khá (&ge;)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={10}
                value={khaMin}
                onChange={(e) => setKhaMin(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Trung bình (&ge;)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={10}
                value={tbMin}
                onChange={(e) => setTbMin(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Điểm nhỏ hơn ngưỡng Trung bình sẽ được xếp loại <strong>Yếu</strong>.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Đang lưu..." : "Lưu cài đặt"}
        </button>
      </form>
    </div>
  );
}
