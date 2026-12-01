import { DocumentsManager } from "@/components/admin/DocumentsManager";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminDocumentsPage() {
  const [documents, classrooms] = await Promise.all([
    prisma.document.findMany({
      orderBy: [{ createdAt: "desc" }],
      include: {
        classroom: { select: { id: true, name: true, academicYear: true } },
      },
    }),
    prisma.classroom.findMany({
      orderBy: [{ academicYear: "desc" }, { name: "asc" }],
      select: { id: true, name: true, academicYear: true },
    }),
  ]);

  const serializedDocs = documents.map((d) => ({
    ...d,
    createdAt: d.createdAt.toISOString(),
  }));

  return (
    <DocumentsManager
      initialDocuments={serializedDocs}
      classrooms={classrooms}
    />
  );
}
