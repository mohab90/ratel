import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  list(user: AuthenticatedUser) {
    return this.prisma.notification.findMany({
      where: { userId: user.sub },
      orderBy: { createdAt: 'desc' },
      take: 100
    });
  }

  unreadCount(user: AuthenticatedUser) {
    return this.prisma.notification.count({ where: { userId: user.sub, readAt: null } });
  }

  async read(user: AuthenticatedUser, id: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId: user.sub },
      data: { readAt: new Date() }
    });
    if (!result.count) throw new NotFoundException('الإشعار غير موجود');
    return { read: true };
  }

  async readAll(user: AuthenticatedUser) {
    await this.prisma.notification.updateMany({
      where: { userId: user.sub, readAt: null },
      data: { readAt: new Date() }
    });
    return { read: true };
  }
}

