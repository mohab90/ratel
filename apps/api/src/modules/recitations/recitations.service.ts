import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApplicationStatus, RecitationStatus, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { StorageService } from '../storage/storage.service';
import { CreateRecitationDto, FeedbackDto, UploadUrlDto } from './recitations.dto';

@Injectable()
export class RecitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService
  ) {}

  createUploadUrl(user: AuthenticatedUser, dto: UploadUrlDto) {
    return this.storage.createUploadUrl('recitations', user.sub, dto.contentType, dto.size);
  }

  async create(user: AuthenticatedUser, dto: CreateRecitationDto) {
    if (!user.roles.includes(Role.STUDENT)) {
      throw new ForbiddenException('إرسال التسميع متاح للطالب');
    }
    if (!dto.storageKey.startsWith(`recitations/${user.sub}/`)) {
      throw new BadRequestException('مسار التسجيل غير مرتبط بحسابك');
    }
    if (dto.surahFrom > dto.surahTo || (dto.surahFrom === dto.surahTo && dto.ayahFrom > dto.ayahTo)) {
      throw new BadRequestException('نطاق الآيات غير صحيح');
    }
    const teacher = await this.prisma.user.findFirst({
      where: {
        id: dto.teacherId,
        section: user.section,
        roles: { has: Role.TEACHER },
        teacherProfile: { approvalStatus: ApplicationStatus.APPROVED }
      }
    });
    if (!teacher) {
      throw new NotFoundException('المقرئ غير معتمد أو غير متاح لقسمك');
    }
    return this.prisma.$transaction(async (tx) => {
      const recitation = await tx.recitation.create({
        data: {
          studentId: user.sub,
          teacherId: dto.teacherId,
          section: user.section,
          surahFrom: dto.surahFrom,
          surahTo: dto.surahTo,
          ayahFrom: dto.ayahFrom,
          ayahTo: dto.ayahTo,
          storageKey: dto.storageKey,
          mimeType: dto.mimeType,
          duration: dto.duration
        }
      });
      await tx.notification.create({
        data: {
          userId: dto.teacherId,
          type: 'RECITATION_RECEIVED',
          payload: { recitationId: recitation.id, studentId: user.sub }
        }
      });
      return recitation;
    });
  }

  list(user: AuthenticatedUser) {
    return this.prisma.recitation.findMany({
      where: user.roles.includes(Role.TEACHER)
        ? { teacherId: user.sub, section: user.section }
        : { studentId: user.sub, section: user.section },
      orderBy: { submittedAt: 'desc' },
      include: { feedback: true }
    });
  }

  async open(user: AuthenticatedUser, id: string) {
    if (!user.roles.includes(Role.TEACHER)) {
      throw new ForbiddenException('فتح التسجيل متاح للمقرئ فقط');
    }
    return this.prisma.recitation.updateMany({
      where: { id, teacherId: user.sub, section: user.section },
      data: {
        status: RecitationStatus.OPENED,
        openedAt: new Date()
      }
    }).then(async (result) => {
      if (result.count === 0) {
        throw new NotFoundException('التسجيل غير موجود أو غير مسند إليك');
      }
      return this.details(user, id);
    });
  }

  async details(user: AuthenticatedUser, id: string) {
    const recitation = await this.prisma.recitation.findFirst({
      where: {
        id,
        section: user.section,
        OR: [{ studentId: user.sub }, { teacherId: user.sub }]
      },
      include: { feedback: true }
    });
    if (!recitation) {
      throw new NotFoundException('التسجيل غير موجود');
    }
    return {
      ...recitation,
      audioUrl: await this.storage.createReadUrl(recitation.storageKey),
      feedback: await Promise.all(recitation.feedback.map(async (item) => ({
        ...item,
        audioUrl: item.audioKey ? await this.storage.createReadUrl(item.audioKey) : null
      })))
    };
  }

  async addFeedback(user: AuthenticatedUser, id: string, dto: FeedbackDto) {
    if (!user.roles.includes(Role.TEACHER)) {
      throw new ForbiddenException('هذه العملية للمقرئ فقط');
    }
    const recitation = await this.prisma.recitation.findFirst({
      where: { id, teacherId: user.sub, section: user.section }
    });
    if (!recitation) {
      throw new NotFoundException('التسجيل غير موجود أو غير مسند إليك');
    }
    if (dto.audioKey && !dto.audioKey.startsWith(`recitations/${user.sub}/`)) {
      throw new BadRequestException('مسار الرد الصوتي غير صحيح');
    }
    return this.prisma.$transaction(async (tx) => {
      const feedback = await tx.recitationFeedback.create({
        data: {
          recitationId: id,
          teacherId: user.sub,
          ayahSurah: dto.ayahSurah,
          ayahNumber: dto.ayahNumber,
          note: dto.note,
          audioKey: dto.audioKey,
          verdict: dto.verdict,
          startMs: dto.startMs,
          endMs: dto.endMs
        }
      });
      await tx.recitation.update({
        where: { id },
        data: {
          status: dto.verdict === 'GOOD' ? RecitationStatus.REVIEWED : RecitationStatus.NEEDS_RESUBMISSION,
          reviewedAt: new Date()
        }
      });
      await tx.notification.create({
        data: {
          userId: recitation.studentId,
          type: 'RECITATION_REVIEWED',
          payload: { recitationId: id, verdict: dto.verdict }
        }
      });
      return feedback;
    });
  }
}

