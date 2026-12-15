import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { ImmediateRequestDto } from './immediate.dto';
import { ImmediateService } from './immediate.service';

@ApiTags('Immediate recitation')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('immediate-requests')
export class ImmediateController {
  constructor(private readonly service: ImmediateService) {}

  @Post()
  create(@Req() request: AuthRequest, @Body() dto: ImmediateRequestDto) {
    return this.service.create(request.user, dto);
  }

  @Get('inbox')
  inbox(@Req() request: AuthRequest) {
    return this.service.inbox(request.user);
  }

  @Post(':id/accept')
  accept(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.service.respond(request.user, id, true);
  }

  @Post(':id/reject')
  reject(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.service.respond(request.user, id, false);
  }

  @Get(':id')
  status(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.service.status(request.user, id);
  }
}
