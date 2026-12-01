"use client";

import { useState } from "react";
import { Download, ExternalLink, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { getDriveDownloadUrl } from "@/lib/drive";
import type { PublicDocumentItem } from "@/lib/public-overview";

interface ClassroomOption {
  id: string;
  name: string;
  academicYear: string;
}

export function DocumentsManager({
  initialDocuments,
  classrooms,
}: {
  initialDocuments: PublicDocumentItem[];
  classrooms: ClassroomOption[];
}) {
  const [documents, setDocuments] =
    useState<PublicDocumentItem[]>(initialDocuments);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    const res = await fetch("/api/admin/documents");
    if (res.ok) {
      const data = (await res.json()) as { documents: PublicDocumentItem[] };
      setDocuments(data.documents);
    }
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setClassroomId("");
    setDriveUrl("");
    setDescription("");
    setIsPublic(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const url = editingId
        ? `/api/admin/documents/${editingId}`
        : "/api/admin/documents";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          classroomId: classroomId || null,
          driveUrl,
          description,
          isPublic,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Không thể lưu tài liệu.");
        return;
      }

      setMessage(editingId ? "Đã cập nhật tài liệu." : "Đã thêm tài liệu mới.");
      resetForm();
      await refresh();
    } finally {
      setLoading(false);
    }
  }

  function startEdit(doc: PublicDocumentItem) {
    setEditingId(doc.id);
    setTitle(doc.title);
    setClassroomId(doc.classroomId ?? "");
    setDriveUrl(doc.driveUrl);
    setDescription(doc.description ?? "");
    setIsPublic(doc.isPublic);
    setError(null);
    setMessage(null);
  }

  async function handleDelete(id: string, docTitle: string) {
    if (!confirm(`Xóa tài liệu "${docTitle}"?`)) return;
    const res = await fetch(`/api/admin/documents/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Quản lý Tài liệu (Google Drive)
        </h1>
        <p className="text-sm text-slate-500">
          Gắn link chia sẻ Google Drive/Docs cho từng lớp để học sinh và người xem tải về.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2 className="text-base font-semibold text-slate-900">
          {editingId ? "Chỉnh sửa tài liệu" : "Thêm link tài liệu mới"}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Tiêu đề tài liệu *
            </label>
            <input
              type="text"
              required
              placeholder="Ví dụ: Đề cương ôn tập Học kỳ 1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Áp dụng cho lớp
            </label>
            <select
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Tài liệu chung (Tất cả các lớp)</option>
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  Lớp {c.name} ({c.academicYear})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Link chia sẻ Google Drive / Docs *
            </label>
            <input
              type="url"
              required
              placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Mô tả ngắn (tùy chọn)
            </label>
            <input
              type="text"
              placeholder="Ghi chú nội dung tài liệu..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Hiển thị công khai cho người xem (Viewer)
        </label>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {editingId ? "Lưu thay đổi" : "Thêm tài liệu"}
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

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Tài liệu</th>
              <th className="px-4 py-3">Lớp</th>
              <th className="px-4 py-3">Hiển thị</th>
              <th className="px-4 py-3">Liên kết</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Chưa có tài liệu nào.
                </td>
              </tr>
            ) : (
              documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-2.5">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                      <div>
                        <p className="font-semibold text-slate-900">{doc.title}</p>
                        {doc.description && (
                          <p className="text-xs text-slate-500">{doc.description}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {doc.classroom ? `Lớp ${doc.classroom.name}` : "Chung"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        doc.isPublic
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {doc.isPublic ? "Công khai" : "Chỉ Admin"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 text-xs font-medium">
                      <a
                        href={getDriveDownloadUrl(doc.driveUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Tải về
                      </a>
                      <a
                        href={doc.driveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-slate-600 hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Mở Drive
                      </a>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(doc)}
                        className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                        title="Sửa"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(doc.id, doc.title)}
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
