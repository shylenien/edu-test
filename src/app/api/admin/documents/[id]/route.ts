import { NextResponse } from "next/server";
import { validateDriveUrl } from "@/lib/drive";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.authorized) return guard.response;

  const { id } = await context.params;

  try {
    const body = (await request.json()) as {
      classroomId?: string | null;
      title?: string;
      description?: string | null;
      driveUrl?: string;
      isPublic?: boolean;
    };

    let validUrl: string | undefined;
    if (body.driveUrl !== undefined) {
      const parsed = validateDriveUrl(body.driveUrl);
      if (!parsed) {
        return NextResponse.json(
          { error: "Link Google Drive không hợp lệ." },
          { status: 400 }
        );
      }
      validUrl = parsed;
    }

    const document = await prisma.document.update({
      where: { id },
      data: {
        ...(body.classroomId !== undefined
          ? { classroomId: body.classroomId?.trim() || null }
          : {}),
        ...(body.title?.trim() ? { title: body.title.trim() } : {}),
        ...(body.description !== undefined
          ? { description: body.description?.trim() || null }
          : {}),
        ...(validUrl ? { driveUrl: validUrl } : {}),
        ...(body.isPublic !== undefined ? { isPublic: body.isPublic } : {}),
      },
      include: {
        classroom: { select: { id: true, name: true, academicYear: true } },
      },
    });

    return NextResponse.json({ document });
  } catch (error) {
    console.error("Update document error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật tài liệu." },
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
    await prisma.document.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete document error:", error);
    return NextResponse.json(
      { error: "Không thể xóa tài liệu." },
      { status: 400 }
    );
  }
}
