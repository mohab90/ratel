import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomInt } from 'node:crypto';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RefreshTokenDto, RequestOtpDto, VerifyOtpDto } from './auth.dto';
import { AuthenticatedUser } from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService
  ) {}

  async requestOtp(dto: RequestOtpDto): Promise<{ sent: true; developmentCode?: string }> {
    const recent = await this.prisma.otpChallenge.findFirst({
      where: {
        phone: dto.phone,
        createdAt: {
          gt: new Date(Date.now() - Number(process.env.OTP_RESEND_SECONDS ?? 60) * 1000)
        }
      }
    });
    if (recent) {
      throw new BadRequestException('تم إرسال رمز مؤخرًا. يرجى الانتظار قبل إعادة المحاولة');
    }

    const code = randomInt(100000, 1_000_000).toString();
    await this.prisma.otpChallenge.create({
      data: {
        phone: dto.phone,
        codeHash: this.hashOtp(dto.phone, code),
        expiresAt: new Date(Date.now() + Number(process.env.OTP_TTL_SECONDS ?? 300) * 1000)
      }
    });

    if (process.env.NODE_ENV === 'production') {
      const endpoint = process.env.OTP_PROVIDER_URL;
      const token = process.env.OTP_PROVIDER_TOKEN;
      if (!endpoint || !token) {
        throw new Error('مزوّد OTP غير مهيأ');
      }
      const delivery = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          to: dto.phone,
          message: `رمز التحقق في رِتل: ${code}`,
          expiresInSeconds: Number(process.env.OTP_TTL_SECONDS ?? 300)
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!delivery.ok) {
        await this.prisma.otpChallenge.deleteMany({
          where: { phone: dto.phone, codeHash: this.hashOtp(dto.phone, code) }
        });
        throw new Error(`تعذر إرسال رمز التحقق من المزوّد (${delivery.status})`);
      }
    }

    return {
      sent: true,
      ...(process.env.NODE_ENV !== 'production' ? { developmentCode: code } : {})
    };
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<{ accessToken: string; refreshToken: string; user: AuthenticatedUser }> {
    const challenge = await this.prisma.otpChallenge.findFirst({
      where: {
        phone: dto.phone,
        consumedAt: null,
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: 'desc' }
    });
    if (!challenge || challenge.attempts >= 5 || challenge.codeHash !== this.hashOtp(dto.phone, dto.code)) {
      if (challenge) {
        await this.prisma.otpChallenge.update({
          where: { id: challenge.id },
          data: { attempts: { increment: 1 } }
        });
      }
      throw new UnauthorizedException('رمز التحقق غير صحيح أو انتهت صلاحيته');
    }

    let user = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
    if (!user) {
      if (!dto.name || !dto.section || dto.isAdult !== true) {
        throw new BadRequestException('يلزم الاسم والقسم وإقرار أن المستخدم بالغ لإنشاء الحساب');
      }
      user = await this.prisma.user.create({
        data: {
          phone: dto.phone,
          name: dto.name,
          section: dto.section,
          isAdult: true,
          sectionLockedAt: new Date(),
          roles: [Role.STUDENT],
          studentProfile: { create: {} }
        }
      });
    }
    if (!user.isAdult) {
      throw new BadRequestException('الإصدار الحالي مخصص للبالغين');
    }
    if (user.accountStatus !== 'ACTIVE') {
      throw new UnauthorizedException('الحساب غير متاح');
    }

    await this.prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() }
    });
    const principal: AuthenticatedUser = {
      sub: user.id,
      phone: user.phone,
      section: user.section,
      roles: user.roles,
      tokenVersion: user.tokenVersion
    };
    return {
      accessToken: await this.sign(principal, this.ttlSeconds(process.env.JWT_ACCESS_TTL, 15 * 60)),
      refreshToken: await this.sign(principal, this.ttlSeconds(process.env.JWT_REFRESH_TTL, 30 * 24 * 60 * 60), true),
      user: principal
    };
  }

  async refresh(dto: RefreshTokenDto): Promise<{ accessToken: string }> {
    let principal: AuthenticatedUser;
    try {
      principal = await this.jwt.verifyAsync<AuthenticatedUser>(dto.refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET
      });
    } catch {
      throw new UnauthorizedException('جلسة التحديث غير صالحة أو انتهت');
    }
    const current = await this.prisma.user.findUnique({ where: { id: principal.sub } });
    if (
      !current ||
      current.accountStatus !== 'ACTIVE' ||
      principal.tokenVersion !== current.tokenVersion
    ) {
      throw new UnauthorizedException('الحساب غير متاح');
    }
    const fresh: AuthenticatedUser = {
      sub: current.id,
      phone: current.phone,
      section: current.section,
      roles: current.roles,
      tokenVersion: current.tokenVersion
    };
    return {
      accessToken: await this.sign(fresh, this.ttlSeconds(process.env.JWT_ACCESS_TTL, 15 * 60))
    };
  }

  async logout(user: AuthenticatedUser): Promise<{ loggedOut: true }> {
    await this.prisma.user.update({
      where: { id: user.sub },
      data: { tokenVersion: { increment: 1 } }
    });
    return { loggedOut: true };
  }

  private hashOtp(phone: string, code: string): string {
    return createHash('sha256').update(`${phone}:${code}:${process.env.JWT_ACCESS_SECRET}`).digest('hex');
  }

  private sign(payload: AuthenticatedUser, expiresIn: number, refresh = false): Promise<string> {
    return this.jwt.signAsync(payload, {
      secret: refresh ? process.env.JWT_REFRESH_SECRET : process.env.JWT_ACCESS_SECRET,
      expiresIn
    });
  }

  private ttlSeconds(value: string | undefined, fallback: number): number {
    if (!value) return fallback;
    const match = value.match(/^(\d+)([mhd])?$/);
    if (!match) return fallback;
    const amount = Number(match[1]);
    const multiplier = match[2] === 'd' ? 86400 : match[2] === 'h' ? 3600 : match[2] === 'm' ? 60 : 1;
    return amount * multiplier;
  }
}

