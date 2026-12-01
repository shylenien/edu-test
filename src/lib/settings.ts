import { prisma } from "@/lib/prisma";
import { DEFAULT_THRESHOLDS, type RankThresholds } from "@/lib/ranking";

export interface SystemSettingsDTO extends RankThresholds {
  hideSensitiveForPublic: boolean;
  showAttendanceForPublic: boolean;
}

export async function getSystemSettings(): Promise<SystemSettingsDTO> {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { id: "default" },
    });
    if (!setting) {
      return {
        hideSensitiveForPublic: false,
        showAttendanceForPublic: true,
        ...DEFAULT_THRESHOLDS,
      };
    }
    return {
      hideSensitiveForPublic: setting.hideSensitiveForPublic,
      showAttendanceForPublic: setting.showAttendanceForPublic,
      gioiMin: setting.gioiMin,
      khaMin: setting.khaMin,
      tbMin: setting.tbMin,
    };
  } catch {
    return {
      hideSensitiveForPublic: false,
      showAttendanceForPublic: true,
      ...DEFAULT_THRESHOLDS,
    };
  }
}
