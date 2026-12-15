import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ServiceType } from '@prisma/client';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { TeachersService } from './teachers.service';

@ApiTags('Teachers')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachers: TeachersService) {}

  @Get()
  list(
    @Req() request: AuthRequest,
    @Query('service') service?: ServiceType,
    @Query('availableNow') availableNow?: string
  ) {
    return this.teachers.list(
      request.user,
      service,
      availableNow === undefined ? undefined : availableNow === 'true'
    );
  }

  @Get(':id')
  details(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.teachers.details(request.user, id);
  }

  @Patch('me/presence')
  updatePresence(
    @Req() request: AuthRequest,
    @Body() body: { availabilityStatus: string }
  ) {
    return this.teachers.updatePresence(request.user, body.availabilityStatus);
  }
}

