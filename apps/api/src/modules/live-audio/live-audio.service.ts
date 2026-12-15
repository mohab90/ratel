import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException
} from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { randomUUID } from 'node:crypto';

type ProviderSession = { roomId: string; joinUrl: string };

@Injectable()
export class LiveAudioService {
  constructor(private readonly prisma: PrismaService) {}

  async joinBooking(user: AuthenticatedUser, bookingId: string): Promise<ProviderSession> {
    const booking = await this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        section: user.section,
        status: BookingStatus.CONFIRMED,
        OR: [{ studentId: user.sub }, { teacherId: user.sub }]
      },
      include: { slot: true, audioSession: true }
    });
    if (!booking) throw new NotFoundException('الحجز غير موجود أو غير متاح لك');

    const now = Date.now();
    if (
      now < booking.slot.startsAt.getTime() - 10 * 60 * 1000 ||
      now > booking.slot.endsAt.getTime() + 30 * 60 * 1000
    ) {
      throw new ForbiddenException('يفتح رابط الجلسة قبل الموعد بعشر دقائق فقط');
    }

    const session = await this.provision({
      key: booking.id,
      existingRoomId: booking.audioSession?.providerRoomId,
      participants: [booking.studentId, booking.teacherId],
      kind: 'booking'
    });
    await this.prisma.audioSession.upsert({
      where: { bookingId: booking.id },
      update: { providerRoomId: session.roomId },
      create: {
        bookingId: booking.id,
        providerRoomId: session.roomId,
        startedAt: new Date(),
        status: 'ACTIVE'
      }
    });
    return session;
  }

  async startImmediate(
    user: AuthenticatedUser,
    requestId: string
  ): Promise<ProviderSession> {
    const request = await this.prisma.immediateRecitationRequest.findFirst({
      where: {
        id: requestId,
        teacherId: user.sub,
        section: user.section,
        status: 'PENDING'
      }
    });
    if (!request) throw new NotFoundException('طلب التسميع الفوري غير متاح');
    const session = await this.provision({
      key: request.id,
      existingRoomId: request.providerRoomId,
      participants: [request.studentId, request.teacherId],
      kind: 'immediate'
    });
    await this.prisma.immediateRecitationRequest.update({
      where: { id: request.id },
      data: { providerRoomId: session.roomId }
    });
    return session;
  }

  async joinImmediate(user: AuthenticatedUser, requestId: string): Promise<ProviderSession> {
    const request = await this.prisma.immediateRecitationRequest.findFirst({
      where: {
        id: requestId,
        section: user.section,
        status: 'ACCEPTED',
        OR: [{ studentId: user.sub }, { teacherId: user.sub }]
      }
    });
    if (!request?.providerRoomId) {
      throw new NotFoundException('لم يبدأ المقرئ الجلسة بعد');
    }
    return this.provision({
      key: request.id,
      existingRoomId: request.providerRoomId,
      participants: [request.studentId, request.teacherId],
      kind: 'immediate'
    });
  }

  private async provision(input: {
    key: string;
    existingRoomId?: string | null;
    participants: string[];
    kind: 'booking' | 'immediate';
  }): Promise<ProviderSession> {
    if (
      process.env.NODE_ENV !== 'production' &&
      process.env.WEBRTC_DEMO_PROVIDER === 'jitsi'
    ) {
      const roomId = input.existingRoomId ?? `RetelDemo-${randomUUID()}`;
      return {
        roomId,
        joinUrl: `https://meet.jit.si/${roomId}#config.prejoinConfig.enabled=true&config.disableDeepLinking=true`
      };
    }
    const endpoint = process.env.WEBRTC_PROVIDER_URL;
    const token = process.env.WEBRTC_PROVIDER_TOKEN;
    if (!endpoint || !token) {
      throw new ServiceUnavailableException('مزود الصوت المباشر غير مهيأ');
    }
    try {
      const response = await fetch(endpoint.replace(/\/+$/, '') + '/rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          roomId: input.existingRoomId ?? undefined,
          externalId: `${input.kind}:${input.key}`,
          participantIds: input.participants,
          audioOnly: true,
          recording: false
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) {
        throw new ServiceUnavailableException('تعذر تجهيز غرفة الصوت الآمنة');
      }
      const data = await response.json() as Partial<ProviderSession>;
      if (!data.roomId || !data.joinUrl) {
        throw new ServiceUnavailableException('استجابة مزود الصوت غير مكتملة');
      }
      return { roomId: data.roomId, joinUrl: data.joinUrl };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException('تعذر الاتصال بمزود الصوت المباشر');
    }
  }
}
