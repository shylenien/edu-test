import { describe, expect, it } from "vitest";
import {
  DEFAULT_THRESHOLDS,
  calculateRank,
  computeAverageScore,
  computeStudentStats,
  normalizeScore,
  resolveStudentRank,
  sanitizeStudentForPublic,
  type PublicStudentInput,
} from "@/lib/ranking";

describe("normalizeScore & computeAverageScore", () => {
  it("clamps, rounds, and handles empty values", () => {
    expect(normalizeScore("")).toBeNull();
    expect(normalizeScore(null)).toBeNull();
    expect(normalizeScore(12)).toBe(10);
    expect(normalizeScore(-2)).toBe(0);
    expect(normalizeScore("8.456")).toBe(8.46);
  });

  it("computes average from subject scores or falls back", () => {
    expect(computeAverageScore(9, 8, 7)).toBe(8);
    expect(computeAverageScore(8.5, 7.5, null)).toBe(8);
    expect(computeAverageScore(null, null, null, 6.8)).toBe(6.8);
    expect(computeAverageScore(null, null, null, null)).toBeNull();
  });
});

describe("calculateRank & resolveStudentRank", () => {
  it("computes ranks using default thresholds", () => {
    expect(calculateRank(9.2, DEFAULT_THRESHOLDS)).toBe("GIOI");
    expect(calculateRank(8.0, DEFAULT_THRESHOLDS)).toBe("GIOI");
    expect(calculateRank(7.9, DEFAULT_THRESHOLDS)).toBe("KHA");
    expect(calculateRank(6.5, DEFAULT_THRESHOLDS)).toBe("KHA");
    expect(calculateRank(5.0, DEFAULT_THRESHOLDS)).toBe("TRUNG_BINH");
    expect(calculateRank(4.9, DEFAULT_THRESHOLDS)).toBe("YEU");
    expect(calculateRank(null, DEFAULT_THRESHOLDS)).toBe("TRUNG_BINH");
  });

  it("supports custom thresholds and manual override", () => {
    const custom = { gioiMin: 9.0, khaMin: 7.0, tbMin: 5.5 };
    expect(calculateRank(8.5, custom)).toBe("KHA");
    expect(resolveStudentRank(8.5, true, "GIOI", custom)).toBe("GIOI");
    expect(resolveStudentRank(8.5, false, "GIOI", custom)).toBe("KHA");
  });
});

describe("sanitizeStudentForPublic", () => {
  const sample: PublicStudentInput = {
    id: "stu-1",
    classroomId: "cls-1",
    fullName: "Nguyễn Minh Anh",
    birthYear: 2011,
    birthPlace: "Hà Nội",
    gender: "FEMALE",
    mathScore: 9.0,
    literatureScore: 8.7,
    englishScore: 9.0,
    averageScore: 8.9,
    rank: "GIOI",
    isRankOverridden: false,
    note: "Tốt",
  };

  it("masks birthYear and birthPlace only when hideSensitive is true", () => {
    expect(sanitizeStudentForPublic(sample, false).birthYear).toBe(2011);
    const masked = sanitizeStudentForPublic(sample, true);
    expect(masked.birthYear).toBeNull();
    expect(masked.birthPlace).toBeNull();
    expect(masked.fullName).toBe("Nguyễn Minh Anh");
  });
});

describe("computeStudentStats", () => {
  it("aggregates gender and rank counts in a single pass", () => {
    const stats = computeStudentStats([
      { gender: "MALE", rank: "GIOI" },
      { gender: "FEMALE", rank: "KHA" },
      { gender: "FEMALE", rank: "TRUNG_BINH" },
      { gender: "OTHER", rank: "YEU" },
    ]);
    expect(stats).toEqual({
      total: 4,
      male: 1,
      female: 2,
      other: 1,
      gioi: 1,
      kha: 1,
      trungBinh: 1,
      yeu: 1,
    });
  });
});
