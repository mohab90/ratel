import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AccountActionDto, ResolveReportDto } from './admin.dto';
import { AdminService } from './admin.service';

@ApiTags('Administration')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get('dashboard')
  dashboard() {
    return this.service.dashboard();
  }

  @Get('users')
  users(@Query('query') query?: string) {
    return this.service.users(query);
  }

  @Get('groups')
  groups() {
    return this.service.groups();
  }

  @Get('reports')
  reports() {
    return this.service.reports();
  }

  @Get('audit-logs')
  auditLogs() {
    return this.service.auditLogs();
  }

  @Patch('users/:id/status')
  setAccountStatus(@Req() request: AuthRequest, @Param('id') id: string, @Body() dto: AccountActionDto) {
    return this.service.setAccountStatus(request.user, id, dto);
  }

  @Patch('reports/:id')
  resolveReport(@Req() request: AuthRequest, @Param('id') id: string, @Body() dto: ResolveReportDto) {
    return this.service.resolveReport(request.user, id, dto);
  }
}

