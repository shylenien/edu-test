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

export async function GET(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const { searchParams } = new URL(request.url);
  const classroomId = searchParams.get("classroomId") || undefined;

  const students = await prisma.student.findMany({
    where: classroomId ? { classroomId } : undefined,
    orderBy: [{ fullName: "asc" }],
    include: {
      classroom: { select: { id: true, name: true, academicYear: true } },
    },
  });

  return NextResponse.json({ students });
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  try {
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

    const fullName = body.fullName?.trim();
    const birthPlace = body.birthPlace?.trim();
    const classroomId = body.classroomId?.trim();
    const birthYear = Number(body.birthYear);

    if (!classroomId || !fullName || !birthPlace || !Number.isFinite(birthYear)) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ Lớp, Họ tên, Năm sinh và Nơi sinh." },
        { status: 400 }
      );
    }

    const settings = await getSystemSettings();
    const mathScore = normalizeScore(body.mathScore);
    const literatureScore = normalizeScore(body.literatureScore);
    const englishScore = normalizeScore(body.englishScore);
    const averageScore = computeAverageScore(
      mathScore,
      literatureScore,
      englishScore,
      normalizeScore(body.averageScore)
    );
    const isRankOverridden = Boolean(body.isRankOverridden && body.rank);
    const rank = resolveStudentRank(
      averageScore,
      isRankOverridden,
      body.rank,
      settings
    );

    const student = await prisma.student.create({
      data: {
        classroomId,
        fullName,
        birthYear: Math.trunc(birthYear),
        birthPlace,
        gender: body.gender ?? "MALE",
        mathScore,
        literatureScore,
        englishScore,
        averageScore,
        rank,
        isRankOverridden,
        note: body.note?.trim() || null,
      },
      include: {
        classroom: { select: { id: true, name: true, academicYear: true } },
      },
    });

    return NextResponse.json({ student }, { status: 201 });
  } catch (error) {
    console.error("Create student error:", error);
    return NextResponse.json(
      { error: "Không thể thêm học sinh." },
      { status: 400 }
    );
  }
}
