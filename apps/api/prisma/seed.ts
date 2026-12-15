import { PrismaClient, Role, Section } from '@prisma/client';
import { config } from 'dotenv';

config({ path: ['.env', '../../.env'], quiet: true });

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const phone = process.env.SEED_ADMIN_PHONE;
  if (!phone || !phone.startsWith('+')) {
    throw new Error('SEED_ADMIN_PHONE مطلوب بصيغة دولية لتنفيذ Seed الإدارة');
  }

  await prisma.user.upsert({
    where: { phone },
    update: { roles: { set: [Role.ADMIN, Role.REVIEWER] }, isAdult: true },
    create: {
      phone,
      name: 'مدير رِتل',
      section: process.env.SEED_ADMIN_SECTION === 'WOMEN' ? Section.WOMEN : Section.MEN,
      isAdult: true,
      roles: [Role.ADMIN, Role.REVIEWER],
      sectionLockedAt: new Date()
    }
  });

  if (process.env.SEED_DEMO_DATA === 'true') {
    const teacherPhone = process.env.SEED_TEACHER_PHONE ?? '+201000000002';
    const studentPhone = process.env.SEED_STUDENT_PHONE ?? '+201000000003';
    const teacher = await prisma.user.upsert({
      where: { phone: teacherPhone },
      update: { roles: [Role.TEACHER, Role.STUDENT], isAdult: true },
      create: {
        phone: teacherPhone,
        name: 'الشيخ عبدالله أحمد',
        section: Section.MEN,
        isAdult: true,
        roles: [Role.TEACHER, Role.STUDENT],
        sectionLockedAt: new Date(),
        studentProfile: { create: {} }
      }
    });
    const student = await prisma.user.upsert({
      where: { phone: studentPhone },
      update: { isAdult: true },
      create: {
        phone: studentPhone,
        name: 'محمد أحمد',
        section: Section.MEN,
        isAdult: true,
        roles: [Role.STUDENT],
        sectionLockedAt: new Date(),
        studentProfile: { create: { dailyGoalMinutes: 20 } }
      }
    });
    const teacherProfile = await prisma.teacherProfile.upsert({
      where: { userId: teacher.id },
      update: {
        approvalStatus: 'APPROVED',
        acceptsTasmee: true,
        acceptsTajweed: true,
        availabilityStatus: 'AVAILABLE'
      },
      create: {
        userId: teacher.id,
        displayName: 'الشيخ عبدالله أحمد',
        bio: 'مقرئ ومعلم للقرآن الكريم والتجويد في بيئة رِتل التجريبية.',
        yearsOfExperience: 12,
        narrations: ['حفص عن عاصم'],
        acceptsTasmee: true,
        acceptsTajweed: true,
        approvalStatus: 'APPROVED',
        availabilityStatus: 'AVAILABLE'
      }
    });
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(18, 0, 0, 0);
    const end = new Date(tomorrow.getTime() + 30 * 60 * 1000);
    const existingSchedule = await prisma.teacherSchedule.findFirst({
      where: { teacherId: teacherProfile.id, startsAt: tomorrow, serviceType: 'TASMEE' }
    });
    if (!existingSchedule) {
      await prisma.teacherSchedule.create({
        data: { teacherId: teacherProfile.id, serviceType: 'TASMEE', startsAt: tomorrow, endsAt: end }
      });
    }
    const group = await prisma.tajweedGroup.findFirst({
      where: { teacherId: teacherProfile.id, title: 'أحكام النون الساكنة' }
    }) ?? await prisma.tajweedGroup.create({
      data: {
        teacherId: teacherProfile.id,
        section: Section.MEN,
        title: 'أحكام النون الساكنة',
        level: 'مبتدئ',
        topic: 'الإظهار والإدغام والإقلاب والإخفاء بتطبيق عملي',
        capacity: 25,
        weekday: 2,
        startsAtLocal: '20:00',
        durationMinutes: 45,
        timeZone: 'Africa/Cairo',
        startsOn: new Date()
      }
    });
    await prisma.groupMember.upsert({
      where: { groupId_studentId: { groupId: group.id, studentId: student.id } },
      update: { status: 'ACTIVE' },
      create: { groupId: group.id, studentId: student.id }
    });
    await prisma.conversation.upsert({
      where: { studentId_teacherId: { studentId: student.id, teacherId: teacher.id } },
      update: {},
      create: {
        studentId: student.id,
        teacherId: teacher.id,
        section: Section.MEN,
        messages: {
          create: {
            senderId: teacher.id,
            recipientId: student.id,
            body: 'مرحبًا بك في رِتل. يسعدني مساعدتك في رحلة الحفظ والتجويد.'
          }
        }
      }
    });
    const welcomeNotification = await prisma.notification.findFirst({
      where: { userId: student.id, type: 'GROUP_JOINED' }
    });
    if (!welcomeNotification) {
      await prisma.notification.createMany({
        data: [
          { userId: student.id, type: 'GROUP_JOINED', payload: { groupId: group.id } },
          { userId: teacher.id, type: 'MESSAGE_RECEIVED', payload: { studentId: student.id } }
        ]
      });
    }
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });

