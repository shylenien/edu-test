import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseStudentsFromXlsxBuffer } from "@/lib/excel";
import { requireAdmin } from "@/lib/rbac";
import { getSystemSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const classroomId = String(formData.get("classroomId") ?? "").trim();

    if (!(file instanceof File) || !classroomId) {
      return NextResponse.json(
        { error: "Vui lòng chọn lớp và file Excel (.xlsx/.csv)." },
        { status: 400 }
      );
    }

    const classroom = await prisma.classroom.findUnique({
      where: { id: classroomId },
    });
    if (!classroom) {
      return NextResponse.json(
        { error: "Lớp học không tồn tại." },
        { status: 404 }
      );
    }

    const settings = await getSystemSettings();
    const arrayBuffer = await file.arrayBuffer();
    const rows = parseStudentsFromXlsxBuffer(arrayBuffer, settings);

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Không đọc được học sinh nào từ file (cần cột 'Họ tên')." },
        { status: 400 }
      );
    }

    const created = await prisma.student.createMany({
      data: rows.map((row) => ({
        classroomId,
        fullName: row.fullName,
        birthYear: row.birthYear,
        birthPlace: row.birthPlace,
        gender: row.gender,
        mathScore: row.mathScore,
        literatureScore: row.literatureScore,
        englishScore: row.englishScore,
        averageScore: row.averageScore,
        rank: row.rank,
        isRankOverridden: false,
        note: row.note,
      })),
    });

    return NextResponse.json({ importedCount: created.count });
  } catch (error) {
    console.error("Import students error:", error);
    return NextResponse.json(
      { error: "Lỗi khi đọc hoặc lưu dữ liệu từ file Excel." },
      { status: 400 }
    );
  }
}
