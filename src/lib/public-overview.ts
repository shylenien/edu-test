import { prisma } from "@/lib/prisma";
import {
  computeStudentStats,
  sanitizeStudentForPublic,
  type AcademicRankValue,
  type GenderValue,
} from "@/lib/ranking";
import { getSystemSettings } from "@/lib/settings";

export interface PublicDocumentItem {
  id: string;
  classroomId: string | null;
  title: string;
  description: string | null;
  driveUrl: string;
  isPublic: boolean;
  createdAt: string;
  classroom: { id: string; name: string; academicYear: string } | null;
}

export async function getPublicOverviewData(
  isAdmin: boolean,
  classroomId?: string
) {
  const [settings, classrooms, students, documents] = await Promise.all([
    getSystemSettings(),
    prisma.classroom.findMany({
      orderBy: [{ academicYear: "desc" }, { name: "asc" }],
      include: { _count: { select: { students: true } } },
    }),
    prisma.student.findMany({
      where: classroomId ? { classroomId } : undefined,
      orderBy: [{ fullName: "asc" }],
      include: {
        classroom: { select: { id: true, name: true, academicYear: true } },
      },
    }),
    prisma.document.findMany({
      where: {
        ...(isAdmin ? {} : { isPublic: true }),
        ...(classroomId
          ? { OR: [{ classroomId }, { classroomId: null }] }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }],
      include: {
        classroom: { select: { id: true, name: true, academicYear: true } },
      },
    }),
  ]);

  const hideSensitive = !isAdmin && settings.hideSensitiveForPublic;

  const sanitizedStudents = students.map((student) =>
    sanitizeStudentForPublic(
      {
        ...student,
        gender: student.gender as GenderValue,
        rank: student.rank as AcademicRankValue,
      },
      hideSensitive
    )
  );

  const publicDocuments: PublicDocumentItem[] = documents.map((doc) => ({
    id: doc.id,
    classroomId: doc.classroomId,
    title: doc.title,
    description: doc.description,
    driveUrl: doc.driveUrl,
    isPublic: doc.isPublic,
    createdAt: doc.createdAt.toISOString(),
    classroom: doc.classroom,
  }));

  return {
    hideSensitive,
    classrooms,
    students: sanitizedStudents,
    documents: publicDocuments,
    stats: computeStudentStats(sanitizedStudents),
  };
}
