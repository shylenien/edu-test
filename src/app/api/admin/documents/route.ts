import { NextResponse } from "next/server";
import { validateDriveUrl } from "@/lib/drive";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const documents = await prisma.document.findMany({
    orderBy: [{ createdAt: "desc" }],
    include: {
      classroom: { select: { id: true, name: true, academicYear: true } },
    },
  });

  return NextResponse.json({ documents });
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  try {
    const body = (await request.json()) as {
      classroomId?: string | null;
      title?: string;
      description?: string | null;
      driveUrl?: string;
      isPublic?: boolean;
    };

    const title = body.title?.trim();
    const validUrl = validateDriveUrl(body.driveUrl ?? "");

    if (!title || !validUrl) {
      return NextResponse.json(
        {
          error:
            "Vui lòng nhập tiêu đề và link Google Drive hợp lệ (https://drive.google.com/... hoặc https://docs.google.com/...).",
        },
        { status: 400 }
      );
    }

    const classroomId = body.classroomId?.trim() || null;

    const document = await prisma.document.create({
      data: {
        classroomId,
        title,
        description: body.description?.trim() || null,
        driveUrl: validUrl,
        isPublic: body.isPublic ?? true,
      },
      include: {
        classroom: { select: { id: true, name: true, academicYear: true } },
      },
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    console.error("Create document error:", error);
    return NextResponse.json(
      { error: "Không thể thêm tài liệu." },
      { status: 400 }
    );
  }
}
