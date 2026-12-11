import * as XLSX from "xlsx";
import type { AttendanceSummaryRow } from "@/lib/attendance";
import {
  ATTENDANCE_LABELS,
  GENDER_LABELS,
  RANK_LABELS,
  calculateRank,
  computeAverageScore,
  normalizeScore,
  type AcademicRankValue,
  type AttendanceStatusValue,
  type GenderValue,
  type RankThresholds,
} from "@/lib/ranking";

export interface StudentExportRow {
  fullName: string;
  birthYear: number;
  birthPlace: string;
  gender: GenderValue;
  mathScore: number | null;
  literatureScore: number | null;
  englishScore: number | null;
  averageScore: number | null;
  rank: AcademicRankValue;
  note: string | null;
  classroomName: string;
}

export function exportStudentsToXlsxBuffer(rows: StudentExportRow[]): Buffer {
  const sheetData = rows.map((row, idx) => ({
    STT: idx + 1,
    "Lớp": row.classroomName,
    "Họ tên": row.fullName,
    "Năm sinh": row.birthYear,
    "Nơi sinh": row.birthPlace,
    "Giới tính": GENDER_LABELS[row.gender],
    "Toán": row.mathScore ?? "",
    "Văn": row.literatureScore ?? "",
    "Anh": row.englishScore ?? "",
    "Điểm tổng kết": row.averageScore ?? "",
    "Xếp loại": RANK_LABELS[row.rank],
    "Ghi chú": row.note ?? "",
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "DanhSachHocSinh");
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export interface ParsedStudentImport {
  fullName: string;
  birthYear: number;
  birthPlace: string;
  gender: GenderValue;
  mathScore: number | null;
  literatureScore: number | null;
  englishScore: number | null;
  averageScore: number | null;
  rank: AcademicRankValue;
  note: string | null;
}

function normalizeGender(raw: unknown): GenderValue {
  const value = String(raw ?? "").trim().toLowerCase();
  if (value === "nữ" || value === "nu" || value === "female" || value === "f") {
    return "FEMALE";
  }
  if (value === "khác" || value === "khac" || value === "other") {
    return "OTHER";
  }
  return "MALE";
}

export function parseStudentsFromXlsxBuffer(
  buffer: ArrayBuffer,
  thresholds: RankThresholds
): ParsedStudentImport[] {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: "",
  });

  const parsed: ParsedStudentImport[] = [];
  for (const row of rawRows) {
    const fullName = String(
      row["Họ tên"] ?? row["Ho ten"] ?? row["fullName"] ?? ""
    ).trim();
    if (!fullName) continue;

    const birthYearRaw = Number(
      row["Năm sinh"] ?? row["Nam sinh"] ?? row["birthYear"] ?? 2010
    );
    const birthYear =
      Number.isFinite(birthYearRaw) && birthYearRaw > 1900
        ? Math.trunc(birthYearRaw)
        : 2010;

    const birthPlace = String(
      row["Nơi sinh"] ?? row["Noi sinh"] ?? row["birthPlace"] ?? "Chưa rõ"
    ).trim() || "Chưa rõ";

    const gender = normalizeGender(
      row["Giới tính"] ?? row["Gioi tinh"] ?? row["gender"]
    );

    const mathScore = normalizeScore(row["Toán"] ?? row["Toan"] ?? row["mathScore"]);
    const literatureScore = normalizeScore(
      row["Văn"] ?? row["Van"] ?? row["Ngữ văn"] ?? row["literatureScore"]
    );
    const englishScore = normalizeScore(
      row["Anh"] ?? row["Tiếng Anh"] ?? row["englishScore"]
    );
    const scoreRaw = row["Điểm tổng kết"] ?? row["Diem"] ?? row["averageScore"];
    const averageScore = computeAverageScore(
      mathScore,
      literatureScore,
      englishScore,
      normalizeScore(scoreRaw)
    );

    const noteVal = String(
      row["Ghi chú"] ?? row["Ghi chu"] ?? row["note"] ?? ""
    ).trim();

    parsed.push({
      fullName,
      birthYear,
      birthPlace,
      gender,
      mathScore,
      literatureScore,
      englishScore,
      averageScore,
      rank: calculateRank(averageScore, thresholds),
      note: noteVal || null,
    });
  }

  return parsed;
}

export interface AttendanceDetailExportRow {
  date: string;
  title: string | null;
  classroomName: string;
  studentName: string;
  status: AttendanceStatusValue;
  note: string | null;
}

export function exportAttendanceToXlsxBuffer(
  summaryRows: AttendanceSummaryRow[],
  detailRows: AttendanceDetailExportRow[]
): Buffer {
  const summarySheet = XLSX.utils.json_to_sheet(
    summaryRows.map((row, idx) => ({
      STT: idx + 1,
      "Lớp": row.classroomName,
      "Họ tên": row.fullName,
      "Tổng buổi": row.totalSessions,
      "Có mặt": row.present,
      "Đi muộn": row.late,
      "Vắng có phép": row.excused,
      "Vắng không phép": row.unexcused,
      "Tỷ lệ chuyên cần (%)": row.attendanceRate,
    }))
  );

  const detailSheet = XLSX.utils.json_to_sheet(
    detailRows.map((row, idx) => ({
      STT: idx + 1,
      "Ngày": row.date,
      "Lớp": row.classroomName,
      "Buổi học": row.title ?? "",
      "Họ tên": row.studentName,
      "Trạng thái": ATTENDANCE_LABELS[row.status],
      "Ghi chú": row.note ?? "",
    }))
  );

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, summarySheet, "TongHopChuyenCan");
  XLSX.utils.book_append_sheet(workbook, detailSheet, "ChiTietDiemDanh");
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
