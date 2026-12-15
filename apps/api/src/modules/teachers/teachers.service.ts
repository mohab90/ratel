import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApplicationStatus, Role, ServiceType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';

@Injectable()
export class TeachersService {
  constructor(private readonly prisma: PrismaService) {}

  list(user: AuthenticatedUser, service?: ServiceType, availableNow?: boolean) {
    return this.prisma.teacherProfile.findMany({
      where: {
        user: {
          section: user.section,
          accountStatus: 'ACTIVE',
          roles: { has: Role.TEACHER }
        },
        approvalStatus: ApplicationStatus.APPROVED,
        OR: [{ approvalExpiresAt: null }, { approvalExpiresAt: { gte: new Date() } }],
        ...(service === ServiceType.TASMEE ? { acceptsTasmee: true } : {}),
        ...(service === ServiceType.INDIVIDUAL_TAJWEED ? { acceptsTajweed: true } : {}),
        ...(availableNow !== undefined ? { availabilityStatus: availableNow ? 'AVAILABLE' : { not: 'AVAILABLE' } } : {})
      },
      orderBy: [
        { availabilityStatus: 'desc' },
        { user: { lastSeenAt: 'desc' } }
      ],
      select: {
        id: true,
        displayName: true,
        bio: true,
        narrations: true,
        acceptsTasmee: true,
        acceptsTajweed: true,
        availabilityStatus: true,
        user: { select: { section: true, lastSeenAt: true } }
      }
    });
  }

  async details(user: AuthenticatedUser, id: string) {
    const teacher = await this.prisma.teacherProfile.findFirst({
      where: {
        id,
        user: { section: user.section, accountStatus: 'ACTIVE', roles: { has: Role.TEACHER } },
        approvalStatus: ApplicationStatus.APPROVED
      },
      include: {
        user: { select: { section: true, lastSeenAt: true } },
        schedules: { where: { status: 'OPEN', startsAt: { gt: new Date() } }, orderBy: { startsAt: 'asc' }, take: 20 }
      }
    });
    if (!teacher) {
      throw new NotFoundException('المقرئ غير موجود أو غير متاح لقسمك');
    }
    return teacher;
  }

  async updatePresence(user: AuthenticatedUser, availabilityStatus: string) {
    if (!user.roles.includes(Role.TEACHER)) {
      throw new ForbiddenException('هذه العملية للمقرئ المعتمد فقط');
    }
    if (!['AVAILABLE', 'BUSY', 'UNAVAILABLE'].includes(availabilityStatus)) {
      throw new ForbiddenException('حالة التوفر غير صحيحة');
    }
    const profile = await this.prisma.teacherProfile.findUnique({ where: { userId: user.sub } });
    if (!profile || profile.approvalStatus !== ApplicationStatus.APPROVED) {
      throw new ForbiddenException('لا يمكن تعديل حالة مقرئ غير معتمد');
    }
    return this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.sub },
        data: { lastSeenAt: new Date() }
      }),
      this.prisma.teacherProfile.update({
        where: { userId: user.sub },
        data: { availabilityStatus }
      })
    ]);
  }
}

