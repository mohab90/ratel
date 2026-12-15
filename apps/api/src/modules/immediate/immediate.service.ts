import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApplicationStatus, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { ImmediateRequestDto } from './immediate.dto';
import { LiveAudioService } from '../live-audio/live-audio.service';

@Injectable()
export class ImmediateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveAudio: LiveAudioService
  ) {}

  async create(user: AuthenticatedUser, dto: ImmediateRequestDto) {
    if (!user.roles.includes(Role.STUDENT)) throw new ForbiddenException('طلب التسميع الفوري متاح للطالب');
    if (dto.ayahFrom > dto.ayahTo) throw new BadRequestException('نطاق الآيات غير صحيح');
    const pending = await this.prisma.immediateRecitationRequest.findFirst({
      where: {
        studentId: user.sub,
        teacherId: dto.teacherId,
        status: 'PENDING',
        expiresAt: { gt: new Date() }
      }
    });
    if (pending) throw new BadRequestException('لديك طلب فوري ينتظر رد هذا المقرئ');
    const teacher = await this.prisma.user.findFirst({
      where: {
        id: dto.teacherId,
        section: user.section,
        roles: { has: Role.TEACHER },
        teacherProfile: { approvalStatus: ApplicationStatus.APPROVED, availabilityStatus: 'AVAILABLE', acceptsTasmee: true }
      }
    });
    if (!teacher) throw new NotFoundException('المقرئ ليس متاحًا لقسمك الآن');
    const request = await this.prisma.immediateRecitationRequest.create({
      data: {
        studentId: user.sub,
        teacherId: dto.teacherId,
        section: user.section,
        surahNumber: dto.surahNumber,
        ayahFrom: dto.ayahFrom,
        ayahTo: dto.ayahTo,
        expiresAt: new Date(Date.now() + 3 * 60 * 1000)
      }
    });
    await this.prisma.notification.create({
      data: {
        userId: dto.teacherId,
        type: 'IMMEDIATE_REQUEST',
        payload: { requestId: request.id, studentId: user.sub, expiresAt: request.expiresAt }
      }
    });
    return request;
  }

  inbox(user: AuthenticatedUser) {
    if (!user.roles.includes(Role.TEACHER)) {
      throw new ForbiddenException('قائمة الطلبات الفورية متاحة للمقرئ');
    }
    return this.prisma.immediateRecitationRequest.findMany({
      where: {
        teacherId: user.sub,
        section: user.section,
        status: 'PENDING',
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: 'asc' }
    });
  }

  async respond(user: AuthenticatedUser, id: string, accepted: boolean) {
    if (!user.roles.includes(Role.TEACHER)) throw new ForbiddenException('رد طلب التسميع متاح للمقرئ');
    const request = await this.prisma.immediateRecitationRequest.findFirst({
      where: { id, teacherId: user.sub, section: user.section, status: 'PENDING', expiresAt: { gt: new Date() } }
    });
    if (!request) throw new NotFoundException('الطلب غير موجود أو انتهت صلاحيته');
    const liveSession = accepted ? await this.liveAudio.startImmediate(user, id) : undefined;
    const updated = await this.prisma.immediateRecitationRequest.update({
      where: { id },
      data: accepted ? { status: 'ACCEPTED', acceptedAt: new Date() } : { status: 'REJECTED', completedAt: new Date() }
    });
    await this.prisma.notification.create({
      data: {
        userId: request.studentId,
        type: accepted ? 'IMMEDIATE_ACCEPTED' : 'IMMEDIATE_REJECTED',
        payload: { requestId: id }
      }
    });
    return liveSession ? { ...updated, liveSession } : updated;
  }

  async status(user: AuthenticatedUser, id: string) {
    const request = await this.prisma.immediateRecitationRequest.findFirst({
      where: {
        id,
        section: user.section,
        OR: [{ studentId: user.sub }, { teacherId: user.sub }]
      }
    });
    if (!request) throw new NotFoundException('طلب التسميع الفوري غير موجود');
    if (request.status === 'ACCEPTED') {
      return {
        ...request,
        liveSession: await this.liveAudio.joinImmediate(user, request.id)
      };
    }
    return request;
  }
}

