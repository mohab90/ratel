import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { CreateGroupDto } from './groups.dto';
import { GroupsService } from './groups.service';

@ApiTags('Groups')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('groups')
export class GroupsController {
  constructor(private readonly groups: GroupsService) {}

  @Get()
  list(@Req() request: AuthRequest) {
    return this.groups.list(request.user);
  }

  @Post()
  create(@Req() request: AuthRequest, @Body() dto: CreateGroupDto) {
    return this.groups.create(request.user, dto);
  }

  @Get('mine')
  mine(@Req() request: AuthRequest) {
    return this.groups.mine(request.user);
  }

  @Post(':id/join')
  join(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.groups.join(request.user, id);
  }

  @Delete(':id/membership')
  leave(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.groups.leave(request.user, id);
  }
}
