import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { CreateReportDto } from './reports.dto';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  create(user: AuthenticatedUser, dto: CreateReportDto) {
    return this.prisma.report.create({
      data: { reporterId: user.sub, targetType: dto.targetType, targetId: dto.targetId, reason: dto.reason }
    });
  }
}

