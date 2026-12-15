import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { DeviceTokenDto, UpdateProfileDto } from './users.dto';
import { QuranPositionDto } from './quran-position.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  me(user: AuthenticatedUser) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: user.sub },
      select: {
        id: true,
        phone: true,
        name: true,
        section: true,
        roles: true,
        timeZone: true,
        createdAt: true,
        studentProfile: true,
        teacherProfile: {
          select: {
            id: true,
            displayName: true,
            approvalStatus: true,
            availabilityStatus: true,
            acceptsTasmee: true,
            acceptsTajweed: true
          }
        }
      }
    });
  }

  update(user: AuthenticatedUser, dto: UpdateProfileDto) {
    return this.prisma.$transaction(async (tx) => {
      const profile = await tx.user.update({
        where: { id: user.sub },
        data: { name: dto.name, timeZone: dto.timeZone }
      });
      if (dto.dailyGoalMinutes !== undefined) {
        await tx.studentProfile.upsert({
          where: { userId: user.sub },
          update: { dailyGoalMinutes: dto.dailyGoalMinutes },
          create: { userId: user.sub, dailyGoalMinutes: dto.dailyGoalMinutes }
        });
      }
      return profile;
    });
  }

  registerDevice(user: AuthenticatedUser, dto: DeviceTokenDto) {
    return this.prisma.deviceToken.upsert({
      where: { token: dto.token },
      update: { userId: user.sub, platform: dto.platform },
      create: { userId: user.sub, token: dto.token, platform: dto.platform }
    });
  }

  quranPosition(user: AuthenticatedUser) {
    return this.prisma.quranPosition.findUnique({ where: { userId: user.sub } });
  }

  saveQuranPosition(user: AuthenticatedUser, dto: QuranPositionDto) {
    return this.prisma.quranPosition.upsert({
      where: { userId: user.sub },
      update: dto,
      create: { userId: user.sub, ...dto }
    });
  }
}

