import { Controller, Get, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get()
  list(@Req() request: AuthRequest) {
    return this.service.list(request.user);
  }

  @Get('unread-count')
  unreadCount(@Req() request: AuthRequest) {
    return this.service.unreadCount(request.user);
  }

  @Patch('read-all')
  readAll(@Req() request: AuthRequest) {
    return this.service.readAll(request.user);
  }

  @Patch(':id/read')
  read(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.service.read(request.user, id);
  }
}
