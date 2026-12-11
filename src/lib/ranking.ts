export type AcademicRankValue = "GIOI" | "KHA" | "TRUNG_BINH" | "YEU";
export type GenderValue = "MALE" | "FEMALE" | "OTHER";
export type AttendanceStatusValue = "PRESENT" | "LATE" | "EXCUSED" | "UNEXCUSED";

export interface RankThresholds {
  gioiMin: number;
  khaMin: number;
  tbMin: number;
}

export const DEFAULT_THRESHOLDS: RankThresholds = {
  gioiMin: 8.0,
  khaMin: 6.5,
  tbMin: 5.0,
};

export const RANK_LABELS: Record<AcademicRankValue, string> = {
  GIOI: "Giỏi",
  KHA: "Khá",
  TRUNG_BINH: "Trung bình",
  YEU: "Yếu",
};

export const GENDER_LABELS: Record<GenderValue, string> = {
  MALE: "Nam",
  FEMALE: "Nữ",
  OTHER: "Khác",
};

export const ATTENDANCE_LABELS: Record<AttendanceStatusValue, string> = {
  PRESENT: "Có mặt",
  LATE: "Đi muộn",
  EXCUSED: "Vắng có phép",
  UNEXCUSED: "Vắng không phép",
};

/**
 * Clamps and rounds a raw score input to [0, 10] with 2 decimal places, or returns null.
 */
export function normalizeScore(raw: unknown): number | null {
  if (raw === "" || raw === null || raw === undefined) {
    return null;
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) {
    return null;
  }
  return Math.min(10, Math.max(0, Math.round(num * 100) / 100));
}

/**
 * Computes average score from available subject scores (Math, Literature, English).
 * Falls back to manual average if no subject scores are provided.
 */
export function computeAverageScore(
  mathScore: number | null,
  literatureScore: number | null,
  englishScore: number | null,
  fallbackAverage: number | null = null
): number | null {
  const scores = [mathScore, literatureScore, englishScore].filter(
    (s): s is number => s !== null && Number.isFinite(s)
  );
  if (scores.length === 0) {
    return fallbackAverage;
  }
  const sum = scores.reduce((acc, s) => acc + s, 0);
  return Math.round((sum / scores.length) * 100) / 100;
}

/**
 * Automatically computes academic rank from an overall score and configured thresholds.
 */
export function calculateRank(
  score: number | null | undefined,
  thresholds: RankThresholds = DEFAULT_THRESHOLDS
): AcademicRankValue {
  if (score === null || score === undefined || Number.isNaN(score)) {
    return "TRUNG_BINH";
  }
  if (score >= thresholds.gioiMin) return "GIOI";
  if (score >= thresholds.khaMin) return "KHA";
  if (score >= thresholds.tbMin) return "TRUNG_BINH";
  return "YEU";
}

/**
 * Resolves the final rank, respecting manual override when enabled.
 */
export function resolveStudentRank(
  averageScore: number | null,
  isRankOverridden: boolean,
  manualRank: AcademicRankValue | undefined,
  thresholds: RankThresholds
): AcademicRankValue {
  if (isRankOverridden && manualRank) {
    return manualRank;
  }
  return calculateRank(averageScore, thresholds);
}

export interface PublicStudentInput {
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
  classroom?: { id: string; name: string; academicYear: string };
}

export interface SanitizedPublicStudent
  extends Omit<PublicStudentInput, "birthYear" | "birthPlace"> {
  birthYear: number | null;
  birthPlace: string | null;
}

/**
 * Masks personal fields (birthYear, birthPlace) for unauthenticated/viewer responses
 * when the admin enables hideSensitiveForPublic.
 */
export function sanitizeStudentForPublic(
  student: PublicStudentInput,
  hideSensitive: boolean
): SanitizedPublicStudent {
  if (!hideSensitive) {
    return { ...student };
  }
  return {
    ...student,
    birthYear: null,
    birthPlace: null,
  };
}

export interface StudentStats {
  total: number;
  male: number;
  female: number;
  other: number;
  gioi: number;
  kha: number;
  trungBinh: number;
  yeu: number;
}

/**
 * Aggregates gender and academic rank counts for a list of students in a single pass.
 */
export function computeStudentStats(
  students: ReadonlyArray<{ gender: GenderValue; rank: AcademicRankValue }>
): StudentStats {
  const stats: StudentStats = {
    total: students.length,
    male: 0,
    female: 0,
    other: 0,
    gioi: 0,
    kha: 0,
    trungBinh: 0,
    yeu: 0,
  };

  for (const s of students) {
    if (s.gender === "MALE") stats.male++;
    else if (s.gender === "FEMALE") stats.female++;
    else stats.other++;

    if (s.rank === "GIOI") stats.gioi++;
    else if (s.rank === "KHA") stats.kha++;
    else if (s.rank === "TRUNG_BINH") stats.trungBinh++;
    else stats.yeu++;
  }

  return stats;
}
