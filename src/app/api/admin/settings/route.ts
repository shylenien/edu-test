import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateRank } from "@/lib/ranking";
import { requireAdmin } from "@/lib/rbac";
import { getSystemSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const settings = await getSystemSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  try {
    const body = (await request.json()) as {
      hideSensitiveForPublic?: boolean;
      showAttendanceForPublic?: boolean;
      gioiMin?: number;
      khaMin?: number;
      tbMin?: number;
    };

    const current = await getSystemSettings();
    const gioiMin = Number(body.gioiMin ?? current.gioiMin);
    const khaMin = Number(body.khaMin ?? current.khaMin);
    const tbMin = Number(body.tbMin ?? current.tbMin);

    if (!(gioiMin > khaMin && khaMin > tbMin && tbMin >= 0 && gioiMin <= 10)) {
      return NextResponse.json(
        { error: "Ngưỡng điểm phải thỏa mãn: 10 >= Giỏi > Khá > Trung bình >= 0." },
        { status: 400 }
      );
    }

    const updated = await prisma.systemSetting.upsert({
      where: { id: "default" },
      update: {
        hideSensitiveForPublic:
          body.hideSensitiveForPublic ?? current.hideSensitiveForPublic,
        showAttendanceForPublic:
          body.showAttendanceForPublic ?? current.showAttendanceForPublic,
        gioiMin,
        khaMin,
        tbMin,
      },
      create: {
        id: "default",
        hideSensitiveForPublic:
          body.hideSensitiveForPublic ?? current.hideSensitiveForPublic,
        showAttendanceForPublic:
          body.showAttendanceForPublic ?? current.showAttendanceForPublic,
        gioiMin,
        khaMin,
        tbMin,
      },
    });

    // Recalculate ranks for students without manual rank override
    const autoStudents = await prisma.student.findMany({
      where: { isRankOverridden: false },
      select: { id: true, averageScore: true },
    });

    await prisma.$transaction(
      autoStudents.map((s) =>
        prisma.student.update({
          where: { id: s.id },
          data: {
            rank: calculateRank(s.averageScore, { gioiMin, khaMin, tbMin }),
          },
        })
      )
    );

    return NextResponse.json({ settings: updated });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json(
      { error: "Không thể lưu cấu hình hệ thống." },
      { status: 400 }
    );
  }
}
