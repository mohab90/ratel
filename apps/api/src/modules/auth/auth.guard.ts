import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from './auth.types';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ headers: { authorization?: string }; user?: AuthenticatedUser }>();
    const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) {
      throw new UnauthorizedException('بيانات الدخول مطلوبة');
    }

    try {
      const principal = await this.jwt.verifyAsync<AuthenticatedUser>(token, {
        secret: process.env.JWT_ACCESS_SECRET
      });
      const current = await this.prisma.user.findUnique({
        where: { id: principal.sub },
        select: {
          id: true,
          phone: true,
          section: true,
          roles: true,
          accountStatus: true,
          tokenVersion: true
        }
      });
      if (
        !current ||
        current.accountStatus !== 'ACTIVE' ||
        principal.tokenVersion !== current.tokenVersion
      ) {
        throw new UnauthorizedException('الحساب غير متاح');
      }
      request.user = {
        sub: current.id,
        phone: current.phone,
        section: current.section,
        roles: current.roles,
        tokenVersion: current.tokenVersion
      };
      return true;
    } catch {
      throw new UnauthorizedException('انتهت صلاحية الجلسة أو بيانات الدخول غير صحيحة');
    }
  }
}

