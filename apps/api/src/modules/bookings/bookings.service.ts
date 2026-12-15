import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApplicationStatus, BookingStatus, Role, SlotStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { CreateBookingDto, CreateScheduleDto } from './bookings.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async createSchedule(user: AuthenticatedUser, dto: CreateScheduleDto) {
    if (!user.roles.includes(Role.TEACHER)) {
      throw new ForbiddenException('إنشاء المواعيد متاح للمقرئ المعتمد');
    }
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (startsAt <= new Date() || endsAt <= startsAt) {
      throw new BadRequestException('الفترة الزمنية غير صحيحة');
    }
    const teacher = await this.prisma.teacherProfile.findUnique({ where: { userId: user.sub } });
    if (!teacher || teacher.approvalStatus !== ApplicationStatus.APPROVED) {
      throw new ForbiddenException('لا يمكن إنشاء موعد قبل اعتماد ملف المقرئ');
    }
    return this.prisma.teacherSchedule.create({
      data: {
        teacherId: teacher.id,
        serviceType: dto.serviceType,
        startsAt,
        endsAt
      }
    });
  }

  availability(user: AuthenticatedUser, teacherId: string) {
    return this.prisma.teacherSchedule.findMany({
      where: {
        teacher: {
          id: teacherId,
          user: { section: user.section },
          approvalStatus: ApplicationStatus.APPROVED
        },
        status: SlotStatus.OPEN,
        startsAt: { gt: new Date() }
      },
      orderBy: { startsAt: 'asc' }
    });
  }

  async book(user: AuthenticatedUser, dto: CreateBookingDto) {
    if (!user.roles.includes(Role.STUDENT)) {
      throw new ForbiddenException('حجز المواعيد متاح للطالب');
    }
    const slot = await this.prisma.teacherSchedule.findFirst({
      where: {
        id: dto.slotId,
        status: SlotStatus.OPEN,
        startsAt: { gt: new Date() },
        teacher: {
          user: { section: user.section, accountStatus: 'ACTIVE', roles: { has: Role.TEACHER } },
          approvalStatus: ApplicationStatus.APPROVED
        }
      },
      include: { teacher: { include: { user: true } } }
    });
    if (!slot) {
      throw new NotFoundException('الموعد غير موجود أو لم يعد متاحًا');
    }

    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.teacherSchedule.updateMany({
        where: { id: slot.id, status: SlotStatus.OPEN, version: slot.version },
        data: { status: SlotStatus.BOOKED, version: { increment: 1 } }
      });
      if (locked.count !== 1) {
        throw new ConflictException('تم حجز هذا الموعد لتوّه');
      }
      const booking = await tx.booking.create({
        data: {
          slotId: slot.id,
          studentId: user.sub,
          teacherId: slot.teacher.userId,
          section: user.section,
          serviceType: slot.serviceType
        }
      });
      await tx.notification.createMany({
        data: [
          { userId: user.sub, type: 'BOOKING_CONFIRMED', payload: { bookingId: booking.id } },
          { userId: slot.teacher.userId, type: 'BOOKING_CONFIRMED', payload: { bookingId: booking.id } }
        ]
      });
      return booking;
    });
  }

  mine(user: AuthenticatedUser) {
    return this.prisma.booking.findMany({
      where: {
        section: user.section,
        OR: [{ studentId: user.sub }, { teacherId: user.sub }]
      },
      orderBy: { createdAt: 'desc' },
      include: { slot: true }
    });
  }

  schedules(user: AuthenticatedUser) {
    if (!user.roles.includes(Role.TEACHER)) {
      throw new ForbiddenException('هذه القائمة للمقرئ المعتمد فقط');
    }
    return this.prisma.teacherSchedule.findMany({
      where: {
        teacher: { userId: user.sub }
      },
      orderBy: { startsAt: 'asc' },
      include: { bookings: true }
    });
  }

  async cancel(user: AuthenticatedUser, id: string) {
    const booking = await this.prisma.booking.findFirst({
      where: { id, section: user.section, OR: [{ studentId: user.sub }, { teacherId: user.sub }] }
    });
    if (!booking || booking.status !== BookingStatus.CONFIRMED) {
      throw new NotFoundException('الحجز غير موجود أو لا يمكن إلغاؤه');
    }
    return this.prisma.$transaction(async (tx) => {
      const cancelled = await tx.booking.update({
        where: { id },
        data: { status: BookingStatus.CANCELLED, cancellationReason: 'تم الإلغاء من قبل المستخدم' }
      });
      await tx.teacherSchedule.update({
        where: { id: booking.slotId },
        data: { status: SlotStatus.OPEN, version: { increment: 1 } }
      });
      return cancelled;
    });
  }
}

