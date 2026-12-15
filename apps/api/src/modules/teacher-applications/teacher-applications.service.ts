import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApplicationStatus, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { StorageService } from '../storage/storage.service';
import { AttachApplicationFileDto, ApplicationUploadDto, CreateTeacherApplicationDto, ReviewApplicationDto } from './teacher-applications.dto';

@Injectable()
export class TeacherApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService
  ) {}

  async apply(user: AuthenticatedUser, dto: CreateTeacherApplicationDto) {
    const existing = await this.prisma.teacherProfile.findUnique({ where: { userId: user.sub } });
    if (existing?.approvalStatus === ApplicationStatus.APPROVED) {
      throw new BadRequestException('أنت معتمد بالفعل');
    }
    const profile = existing ?? await this.prisma.teacherProfile.create({
      data: {
        userId: user.sub,
        displayName: dto.displayName,
        bio: dto.bio,
        narrations: dto.narrations,
        acceptsTasmee: dto.acceptsTasmee,
        acceptsTajweed: dto.acceptsTajweed
      }
    });
    const pending = await this.prisma.teacherApplication.findFirst({
      where: {
        teacherId: profile.id,
        status: { in: [ApplicationStatus.DRAFT, ApplicationStatus.SUBMITTED, ApplicationStatus.IN_REVIEW, ApplicationStatus.CHANGES_REQUESTED] }
      }
    });
    if (pending) {
      throw new BadRequestException('لديك طلب اعتماد قائم بالفعل');
    }
    return this.prisma.teacherApplication.create({
      data: {
        teacherId: profile.id,
        applicantUserId: user.sub,
        status: ApplicationStatus.SUBMITTED,
        submittedAt: new Date()
      }
    });
  }

  async uploadUrl(user: AuthenticatedUser, id: string, dto: ApplicationUploadDto) {
    await this.ownedApplication(user, id);
    const isAudio = dto.contentType.startsWith('audio/');
    if (dto.kind === 'CREDENTIAL' && isAudio) {
      throw new BadRequestException('ملف المؤهل يجب أن يكون صورة أو ملف PDF');
    }
    if (dto.kind !== 'CREDENTIAL' && !isAudio) {
      throw new BadRequestException('العينة الصوتية يجب أن تكون ملف صوت');
    }
    return this.storage.createUploadUrl('teacher-applications', user.sub, dto.contentType, dto.size);
  }

  async attachFile(user: AuthenticatedUser, id: string, dto: AttachApplicationFileDto) {
    const application = await this.ownedApplication(user, id);
    if (!dto.storageKey.startsWith(`teacher-applications/${user.sub}/`)) {
      throw new BadRequestException('مسار الملف لا يخص حسابك');
    }
    return this.prisma.$transaction(async (tx) => {
      const file = dto.kind === 'CREDENTIAL'
        ? await tx.teacherCredential.create({
        data: {
          applicationId: id,
          credentialType: 'UNSPECIFIED',
          storageKey: dto.storageKey
        }
      })
        : await tx.applicationAudioSample.create({
          data: {
            applicationId: id,
            sampleType: dto.kind,
            storageKey: dto.storageKey
          }
        });
      if (application.status === ApplicationStatus.CHANGES_REQUESTED) {
        await tx.teacherApplication.update({
          where: { id },
          data: {
            status: ApplicationStatus.SUBMITTED,
            submittedAt: new Date(),
            decisionAt: null
          }
        });
      }
      return file;
    });
  }

  async audioSamples(user: AuthenticatedUser, id: string) {
    this.requireReviewer(user);
    const application = await this.prisma.teacherApplication.findFirst({
      where: { id, applicant: { section: user.section } },
      include: { samples: true }
    });
    if (!application) {
      throw new NotFoundException('طلب الاعتماد غير موجود');
    }

    return Promise.all(application.samples.map(async (sample) => ({
      ...sample,
      url: await this.storage.createReadUrl(sample.storageKey)
    })));
  }

  async reviewFiles(user: AuthenticatedUser, id: string) {
    this.requireReviewer(user);
    const application = await this.prisma.teacherApplication.findFirst({
      where: { id, applicant: { section: user.section } },
      include: { documents: true, samples: true }
    });
    if (!application) {
      throw new NotFoundException('طلب الاعتماد غير موجود');
    }
    const documents = await Promise.all(application.documents.map(async (file) => ({
      id: file.id,
      kind: 'CREDENTIAL',
      label: file.credentialType,
      url: await this.storage.createReadUrl(file.storageKey)
    })));
    const samples = await Promise.all(application.samples.map(async (file) => ({
      id: file.id,
      kind: file.sampleType,
      label: file.sampleType,
      url: await this.storage.createReadUrl(file.storageKey)
    })));
    return [...documents, ...samples];
  }

  async mine(user: AuthenticatedUser) {
    return this.prisma.teacherApplication.findFirst({
      where: { applicantUserId: user.sub },
      orderBy: { createdAt: 'desc' },
      include: { documents: true, samples: true }
    });
  }

  async pending(user: AuthenticatedUser) {
    this.requireReviewer(user);
    return this.prisma.teacherApplication.findMany({
      where: {
        applicant: { section: user.section },
        status: { in: [ApplicationStatus.SUBMITTED, ApplicationStatus.IN_REVIEW] }
      },
      orderBy: { submittedAt: 'asc' },
      include: {
        applicant: { select: { id: true, name: true, phone: true, section: true } },
        teacher: true,
        documents: true,
        samples: true
      }
    });
  }

  async review(user: AuthenticatedUser, id: string, dto: ReviewApplicationDto) {
    this.requireReviewer(user);
    const reviewStatuses: ApplicationStatus[] = [
      ApplicationStatus.APPROVED,
      ApplicationStatus.REJECTED,
      ApplicationStatus.CHANGES_REQUESTED,
      ApplicationStatus.SUSPENDED
    ];
    if (!reviewStatuses.includes(dto.status)) {
      throw new BadRequestException('حالة المراجعة غير صالحة');
    }
    const application = await this.prisma.teacherApplication.findFirst({
      where: { id, applicant: { section: user.section } },
      include: { teacher: true }
    });
    if (!application) {
      throw new NotFoundException('طلب الاعتماد غير موجود');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.teacherApplication.update({
        where: { id },
        data: {
          status: dto.status,
          reviewerId: user.sub,
          decisionAt: new Date(),
          decisionReason: dto.reason
        }
      });
      await tx.teacherProfile.update({
        where: { id: application.teacherId },
        data: { approvalStatus: dto.status }
      });
      if (dto.status === ApplicationStatus.APPROVED) {
        const applicant = await tx.user.findUniqueOrThrow({ where: { id: application.applicantUserId } });
        await tx.user.update({
          where: { id: application.applicantUserId },
          data: { roles: Array.from(new Set([...applicant.roles, Role.TEACHER])) }
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: user.sub,
          action: `TEACHER_APPLICATION_${dto.status}`,
          targetType: 'TeacherApplication',
          targetId: id,
          metadata: { reason: dto.reason ?? null, fromStatus: application.status }
        }
      });
      await tx.notification.create({
        data: {
          userId: application.applicantUserId,
          type: 'TEACHER_APPLICATION_UPDATED',
          payload: { applicationId: id, status: dto.status, reason: dto.reason ?? null }
        }
      });
      return updated;
    });
  }

  private requireReviewer(user: AuthenticatedUser): void {
    if (!user.roles.includes(Role.REVIEWER) && !user.roles.includes(Role.ADMIN)) {
      throw new ForbiddenException('هذه العملية لفريق مراجعة الاعتماد فقط');
    }
  }

  private async ownedApplication(user: AuthenticatedUser, id: string) {
    const application = await this.prisma.teacherApplication.findFirst({
      where: { id, applicantUserId: user.sub }
    });
    const editableStatuses: ApplicationStatus[] = [
      ApplicationStatus.DRAFT,
      ApplicationStatus.SUBMITTED,
      ApplicationStatus.CHANGES_REQUESTED
    ];
    if (!application || !editableStatuses.includes(application.status)) {
      throw new NotFoundException('لا يمكن تعديل طلب الاعتماد المطلوب');
    }
    return application;
  }
}

