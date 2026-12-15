import { Injectable, NotFoundException } from '@nestjs/common';
import { ApplicationStatus, BookingStatus, RecitationStatus, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { AccountActionDto, ResolveReportDto } from './admin.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard() {
    const [
      students,
      teachers,
      pendingApplications,
      pendingRecitations,
      activeGroups,
      confirmedBookings,
      openReports
    ] = await this.prisma.$transaction([
      this.prisma.user.count({ where: { roles: { has: Role.STUDENT } } }),
      this.prisma.teacherProfile.count({ where: { approvalStatus: ApplicationStatus.APPROVED } }),
      this.prisma.teacherApplication.count({ where: { status: { in: [ApplicationStatus.SUBMITTED, ApplicationStatus.IN_REVIEW] } } }),
      this.prisma.recitation.count({ where: { status: { in: [RecitationStatus.PENDING, RecitationStatus.OPENED, RecitationStatus.IN_REVIEW] } } }),
      this.prisma.tajweedGroup.count({ where: { status: 'OPEN' } }),
      this.prisma.booking.count({ where: { status: BookingStatus.CONFIRMED, slot: { startsAt: { gte: new Date() } } } }),
      this.prisma.report.count({ where: { status: { in: ['OPEN', 'INVESTIGATING'] } } })
    ]);
    return { students, teachers, pendingApplications, pendingRecitations, activeGroups, confirmedBookings, openReports };
  }

  users(query?: string) {
    return this.prisma.user.findMany({
      where: query ? {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { phone: { contains: query } }
        ]
      } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        name: true,
        phone: true,
        section: true,
        roles: true,
        accountStatus: true,
        createdAt: true,
        teacherProfile: { select: { id: true, approvalStatus: true, displayName: true } }
      }
    });
  }

  groups() {
    return this.prisma.tajweedGroup.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        teacher: { select: { displayName: true } },
        _count: { select: { members: true, sessions: true } }
      }
    });
  }

  reports() {
    return this.prisma.report.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  }

  auditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { actor: { select: { id: true, name: true, phone: true } } }
    });
  }

  async setAccountStatus(admin: AuthenticatedUser, userId: string, dto: AccountActionDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { teacherProfile: true } });
    if (!user) throw new NotFoundException('المستخدم غير موجود');
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id: userId }, data: { accountStatus: dto.status } });
      if (user.teacherProfile) {
        await tx.teacherProfile.update({
          where: { userId },
          data: dto.status === 'SUSPENDED' ? { availabilityStatus: 'UNAVAILABLE' } : {}
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: admin.sub,
          action: `ACCOUNT_${dto.status}`,
          targetType: 'User',
          targetId: userId,
          metadata: { reason: dto.reason ?? null, previousStatus: user.accountStatus }
        }
      });
      return updated;
    });
  }

  async resolveReport(admin: AuthenticatedUser, id: string, dto: ResolveReportDto) {
    const report = await this.prisma.report.findUnique({ where: { id } });
    if (!report) throw new NotFoundException('البلاغ غير موجود');
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.report.update({ where: { id }, data: { status: dto.status } });
      await tx.auditLog.create({
        data: {
          actorId: admin.sub,
          action: `REPORT_${dto.status}`,
          targetType: 'Report',
          targetId: id,
          metadata: { note: dto.note ?? null, previousStatus: report.status }
        }
      });
      return updated;
    });
  }
}

