import { NextResponse } from "next/server";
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
      name?: string;
      academicYear?: string;
      description?: string | null;
    };

    const classroom = await prisma.classroom.update({
      where: { id },
      data: {
        ...(body.name?.trim() ? { name: body.name.trim() } : {}),
        ...(body.academicYear?.trim()
          ? { academicYear: body.academicYear.trim() }
          : {}),
        ...(body.description !== undefined
          ? { description: body.description?.trim() || null }
          : {}),
      },
    });

    return NextResponse.json({ classroom });
  } catch (error) {
    console.error("Update classroom error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật lớp học." },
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
    await prisma.classroom.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete classroom error:", error);
    return NextResponse.json(
      { error: "Không thể xóa lớp học." },
      { status: 400 }
    );
  }
}
