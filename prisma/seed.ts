import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.systemSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      hideSensitiveForPublic: false,
      gioiMin: 8.0,
      khaMin: 6.5,
      tbMin: 5.0,
    },
  });

  const class10A1 = await prisma.classroom.upsert({
    where: {
      name_academicYear: {
        name: "10A1",
        academicYear: "2026-2027",
      },
    },
    update: {},
    create: {
      name: "10A1",
      academicYear: "2026-2027",
      description: "Lớp chọn Khoa học Tự nhiên",
    },
  });

  const class10A2 = await prisma.classroom.upsert({
    where: {
      name_academicYear: {
        name: "10A2",
        academicYear: "2026-2027",
      },
    },
    update: {},
    create: {
      name: "10A2",
      academicYear: "2026-2027",
      description: "Lớp cơ bản",
    },
  });

  const sampleStudents = [
    {
      classroomId: class10A1.id,
      fullName: "Nguyễn Minh Anh",
      birthYear: 2011,
      birthPlace: "Hà Nội",
      gender: "FEMALE",
      mathScore: 9.2,
      literatureScore: 8.6,
      englishScore: 8.9,
      averageScore: 8.9,
      rank: "GIOI",
      isRankOverridden: false,
      note: "Chăm chỉ, tích cực phát biểu",
    },
    {
      classroomId: class10A1.id,
      fullName: "Trần Quốc Bảo",
      birthYear: 2011,
      birthPlace: "Hải Phòng",
      gender: "MALE",
      mathScore: 7.8,
      literatureScore: 7.0,
      englishScore: 7.4,
      averageScore: 7.4,
      rank: "KHA",
      isRankOverridden: false,
      note: "Cần chú ý đúng giờ hơn",
    },
    {
      classroomId: class10A1.id,
      fullName: "Lê Hoàng Nam",
      birthYear: 2011,
      birthPlace: "Đà Nẵng",
      gender: "MALE",
      mathScore: 5.5,
      literatureScore: 6.0,
      englishScore: 5.9,
      averageScore: 5.8,
      rank: "TRUNG_BINH",
      isRankOverridden: false,
      note: "Tiến bộ ở nửa cuối kỳ",
    },
    {
      classroomId: class10A2.id,
      fullName: "Phạm Thu Hà",
      birthYear: 2011,
      birthPlace: "TP. Hồ Chí Minh",
      gender: "FEMALE",
      mathScore: 8.5,
      literatureScore: 8.0,
      englishScore: 8.1,
      averageScore: 8.2,
      rank: "GIOI",
      isRankOverridden: false,
      note: "Lớp trưởng gương mẫu",
    },
    {
      classroomId: class10A2.id,
      fullName: "Vũ Đức Thịnh",
      birthYear: 2011,
      birthPlace: "Nghệ An",
      gender: "MALE",
      mathScore: 4.2,
      literatureScore: 4.8,
      englishScore: 4.5,
      averageScore: 4.5,
      rank: "YEU",
      isRankOverridden: false,
      note: "Cần phụ đạo thêm",
    },
  ];

  const existingCount = await prisma.student.count();
  if (existingCount === 0) {
    await prisma.student.createMany({
      data: sampleStudents,
    });
  } else {
    for (const sample of sampleStudents) {
      await prisma.student.updateMany({
        where: {
          fullName: sample.fullName,
          mathScore: null,
          literatureScore: null,
          englishScore: null,
        },
        data: {
          mathScore: sample.mathScore,
          literatureScore: sample.literatureScore,
          englishScore: sample.englishScore,
          averageScore: sample.averageScore,
        },
      });
    }
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
