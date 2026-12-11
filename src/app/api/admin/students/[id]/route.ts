import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  computeAverageScore,
  normalizeScore,
  resolveStudentRank,
  type AcademicRankValue,
  type GenderValue,
} from "@/lib/ranking";
import { requireAdmin } from "@/lib/rbac";
import { getSystemSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const { id } = await context.params;

  try {
    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy học sinh." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as {
      classroomId?: string;
      fullName?: string;
      birthYear?: number;
      birthPlace?: string;
      gender?: GenderValue;
      mathScore?: number | null;
      literatureScore?: number | null;
      englishScore?: number | null;
      averageScore?: number | null;
      rank?: AcademicRankValue;
      isRankOverridden?: boolean;
      note?: string | null;
    };

    const settings = await getSystemSettings();
    const mathScore =
      body.mathScore === undefined
        ? existing.mathScore
        : normalizeScore(body.mathScore);
    const literatureScore =
      body.literatureScore === undefined
        ? existing.literatureScore
        : normalizeScore(body.literatureScore);
    const englishScore =
      body.englishScore === undefined
        ? existing.englishScore
        : normalizeScore(body.englishScore);

    const fallbackAverage =
      body.averageScore === undefined
        ? existing.averageScore
        : normalizeScore(body.averageScore);

    const averageScore = computeAverageScore(
      mathScore,
      literatureScore,
      englishScore,
      fallbackAverage
    );

    const isRankOverridden =
      body.isRankOverridden !== undefined
        ? body.isRankOverridden
        : existing.isRankOverridden;

    const rank = resolveStudentRank(
      averageScore,
      isRankOverridden,
      body.rank ?? (existing.rank as AcademicRankValue),
      settings
    );

    const student = await prisma.student.update({
      where: { id },
      data: {
        ...(body.classroomId ? { classroomId: body.classroomId } : {}),
        ...(body.fullName?.trim() ? { fullName: body.fullName.trim() } : {}),
        ...(body.birthYear !== undefined
          ? { birthYear: Math.trunc(Number(body.birthYear)) }
          : {}),
        ...(body.birthPlace?.trim()
          ? { birthPlace: body.birthPlace.trim() }
          : {}),
        ...(body.gender ? { gender: body.gender } : {}),
        mathScore,
        literatureScore,
        englishScore,
        averageScore,
        rank,
        isRankOverridden,
        ...(body.note !== undefined ? { note: body.note?.trim() || null } : {}),
      },
      include: {
        classroom: { select: { id: true, name: true, academicYear: true } },
      },
    });

    return NextResponse.json({ student });
  } catch (error) {
    console.error("Update student error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật học sinh." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const { id } = await context.params;

  try {
    await prisma.student.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete student error:", error);
    return NextResponse.json(
      { error: "Không thể xóa học sinh." },
      { status: 400 }
    );
  }
}
