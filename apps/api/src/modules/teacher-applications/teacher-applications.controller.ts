import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '@prisma/client';
import { ApplicationUploadDto, AttachApplicationFileDto, CreateTeacherApplicationDto, ReviewApplicationDto } from './teacher-applications.dto';
import { TeacherApplicationsService } from './teacher-applications.service';

@ApiTags('Teacher applications')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Controller()
export class TeacherApplicationsController {
  constructor(private readonly service: TeacherApplicationsService) {}

  @Post('teacher-applications')
  create(@Req() request: AuthRequest, @Body() dto: CreateTeacherApplicationDto) {
    return this.service.apply(request.user, dto);
  }

  @Get('teacher-applications/me')
  mine(@Req() request: AuthRequest) {
    return this.service.mine(request.user);
  }

  @Post('teacher-applications/:id/upload-url')
  uploadUrl(
    @Req() request: AuthRequest,
    @Param('id') id: string,
    @Body() dto: ApplicationUploadDto
  ) {
    return this.service.uploadUrl(request.user, id, dto);
  }

  @Post('teacher-applications/:id/files')
  attachFile(
    @Req() request: AuthRequest,
    @Param('id') id: string,
    @Body() dto: AttachApplicationFileDto
  ) {
    return this.service.attachFile(request.user, id, dto);
  }

  @Get('admin/teacher-applications')
  @Roles(Role.REVIEWER, Role.ADMIN)
  pending(@Req() request: AuthRequest) {
    return this.service.pending(request.user);
  }

  @Get('admin/teacher-applications/:id/audio-samples')
  @Roles(Role.REVIEWER, Role.ADMIN)
  audioSamples(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.service.audioSamples(request.user, id);
  }

  @Get('admin/teacher-applications/:id/files')
  @Roles(Role.REVIEWER, Role.ADMIN)
  reviewFiles(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.service.reviewFiles(request.user, id);
  }

  @Patch('admin/teacher-applications/:id/review')
  @Roles(Role.REVIEWER, Role.ADMIN)
  review(
    @Req() request: AuthRequest,
    @Param('id') id: string,
    @Body() dto: ReviewApplicationDto
  ) {
    return this.service.review(request.user, id, dto);
  }
}
