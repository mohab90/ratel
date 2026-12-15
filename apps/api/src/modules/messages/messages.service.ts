import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ApplicationStatus, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { CreateConversationDto, CreateMessageDto } from './messages.dto';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService
  ) {}

  audioUploadUrl(user: AuthenticatedUser, id: string) {
    return this.prisma.conversation.findFirst({
      where: { id, section: user.section, OR: [{ studentId: user.sub }, { teacherId: user.sub }] }
    }).then(async (conversation) => {
      if (!conversation) throw new NotFoundException('المحادثة غير موجودة');
      return this.storage.createUploadUrl('messages', user.sub, 'audio/aac');
    });
  }

  async conversations(user: AuthenticatedUser) {
    return this.prisma.conversation.findMany({
      where: {
        section: user.section,
        OR: [{ studentId: user.sub }, { teacherId: user.sub }]
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: { orderBy: { createdAt: 'desc' }, take: 1 }
      }
    });
  }

  async createConversation(user: AuthenticatedUser, dto: CreateConversationDto) {
    if (!user.roles.includes(Role.STUDENT)) {
      throw new ForbiddenException('إنشاء المحادثة يبدأ من حساب الطالب');
    }
    const teacher = await this.prisma.user.findFirst({
      where: {
        id: dto.teacherId,
        section: user.section,
        accountStatus: 'ACTIVE',
        roles: { has: Role.TEACHER },
        teacherProfile: { approvalStatus: ApplicationStatus.APPROVED }
      }
    });
    if (!teacher) {
      throw new NotFoundException('المقرئ غير معتمد أو خارج قسمك');
    }
    if (dto.recitationId) {
      const recitation = await this.prisma.recitation.findFirst({
        where: { id: dto.recitationId, studentId: user.sub, teacherId: dto.teacherId, section: user.section }
      });
      if (!recitation) throw new ForbiddenException('التسميع غير مرتبط بك وبالمقرئ المطلوب');
    }
    return this.prisma.conversation.upsert({
      where: {
        studentId_teacherId: {
          studentId: user.sub,
          teacherId: dto.teacherId
        }
      },
      update: {},
      create: {
        studentId: user.sub,
        teacherId: dto.teacherId,
        section: user.section,
        recitationId: dto.recitationId
      }
    });
  }

  async messages(user: AuthenticatedUser, id: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id, section: user.section, OR: [{ studentId: user.sub }, { teacherId: user.sub }] }
    });
    if (!conversation) throw new NotFoundException('المحادثة غير موجودة');
    const messages = await this.prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: 'asc' }
    });
    await this.prisma.message.updateMany({
      where: { conversationId: id, recipientId: user.sub, readAt: null },
      data: { readAt: new Date() }
    });
    return Promise.all(messages.map(async (message) => ({
      ...message,
      audioUrl: message.audioKey ? await this.storage.createReadUrl(message.audioKey) : null
    })));
  }

  async send(user: AuthenticatedUser, id: string, dto: CreateMessageDto) {
    if (!dto.body?.trim() && !dto.audioKey) {
      throw new BadRequestException('أدخل نص الرسالة أو تسجيلًا صوتيًا');
    }
    const conversation = await this.prisma.conversation.findFirst({
      where: { id, section: user.section, OR: [{ studentId: user.sub }, { teacherId: user.sub }] }
    });
    if (!conversation) throw new NotFoundException('المحادثة غير موجودة');
    if (dto.audioKey && !dto.audioKey.startsWith(`messages/${user.sub}/`)) {
      throw new BadRequestException('مسار الصوت لا يخص حسابك');
    }
    const recipientId = conversation.studentId === user.sub ? conversation.teacherId : conversation.studentId;
    return this.prisma.$transaction(async (tx) => {
      const message = await tx.message.create({
        data: { conversationId: id, senderId: user.sub, recipientId, body: dto.body?.trim(), audioKey: dto.audioKey }
      });
      await tx.conversation.update({ where: { id }, data: { updatedAt: new Date() } });
      await tx.notification.create({
        data: {
          userId: recipientId,
          type: 'MESSAGE_RECEIVED',
          payload: { conversationId: id, messageId: message.id }
        }
      });
      return message;
    });
  }
}

