import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApplicationStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { CreateGroupDto } from './groups.dto';

@Injectable()
export class GroupsService {
  constructor(private readonly prisma: PrismaService) {}

  list(user: AuthenticatedUser) {
    return this.prisma.tajweedGroup.findMany({
      where: {
        section: user.section,
        status: 'OPEN',
        teacher: {
          user: { roles: { has: Role.TEACHER }, accountStatus: 'ACTIVE' },
          approvalStatus: ApplicationStatus.APPROVED
        }
      },
      orderBy: { startsOn: 'asc' },
      include: {
        teacher: { select: { id: true, displayName: true } },
        _count: { select: { members: true } }
      }
    });
  }

  async create(user: AuthenticatedUser, dto: CreateGroupDto) {
    if (!user.roles.includes(Role.TEACHER)) {
      throw new ForbiddenException('إنشاء المجموعات متاح للمقرئ المعتمد');
    }

    const teacher = await this.prisma.teacherProfile.findUnique({ where: { userId: user.sub } });
    if (!teacher || teacher.approvalStatus !== ApplicationStatus.APPROVED) {
      throw new ForbiddenException('ملف المقرئ غير موجود أو غير معتمد');
    }
    return this.prisma.tajweedGroup.create({
      data: {
        teacherId: teacher.id,
        section: user.section,
        title: dto.title,
        level: dto.level,
        topic: dto.topic,
        capacity: dto.capacity,
        weekday: dto.weekday,
        startsAtLocal: dto.startsAtLocal,
        durationMinutes: dto.durationMinutes,
        timeZone: dto.timeZone,
        startsOn: new Date(dto.startsOn)
      }
    });
  }

  mine(user: AuthenticatedUser) {
    if (!user.roles.includes(Role.TEACHER)) {
      throw new ForbiddenException('هذه القائمة للمقرئ المعتمد فقط');
    }
    return this.prisma.tajweedGroup.findMany({
      where: { teacher: { userId: user.sub }, section: user.section },
      orderBy: { createdAt: 'desc' },
      include: {
        members: { where: { status: 'ACTIVE' }, select: { id: true, joinedAt: true } },
        sessions: { orderBy: { startsAt: 'asc' }, take: 12 }
      }
    });
  }

  async join(user: AuthenticatedUser, id: string) {
    if (!user.roles.includes(Role.STUDENT)) {
      throw new ForbiddenException('الانضمام للحلقات متاح للطلاب');
    }
    return this.prisma.$transaction(async (tx) => {
      const group = await tx.tajweedGroup.findFirst({
        where: { id, section: user.section, status: 'OPEN' },
        include: { _count: { select: { members: true } } }
      });
      if (!group) {
        throw new NotFoundException('المجموعة غير موجودة في قسمك');
      }
      const activeCount = await tx.groupMember.count({
        where: { groupId: id, status: 'ACTIVE' }
      });
      if (activeCount >= group.capacity) {
        throw new ConflictException('اكتملت المجموعة');
      }
      const exists = await tx.groupMember.findUnique({
        where: { groupId_studentId: { groupId: id, studentId: user.sub } }
      });
      if (exists) {
        if (exists.status === 'ACTIVE') return exists;
        return tx.groupMember.update({
          where: { id: exists.id },
          data: { status: 'ACTIVE', joinedAt: new Date() }
        });
      }
      const member = await tx.groupMember.create({ data: { groupId: id, studentId: user.sub } });
      await tx.notification.create({
        data: {
          userId: user.sub,
          type: 'GROUP_JOINED',
          payload: { groupId: id }
        }
      });
      return member;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async leave(user: AuthenticatedUser, id: string) {
    if (!user.roles.includes(Role.STUDENT)) {
      throw new ForbiddenException('عضوية الحلقات متاحة للطلاب');
    }
    const member = await this.prisma.groupMember.findUnique({
      where: { groupId_studentId: { groupId: id, studentId: user.sub } }
    });
    if (!member) {
      throw new NotFoundException('أنت لست عضوًا في هذه المجموعة');
    }
    return this.prisma.groupMember.update({
      where: { groupId_studentId: { groupId: id, studentId: user.sub } },
      data: { status: 'LEFT' }
    });
  }
}

