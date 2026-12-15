import { Body, Controller, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { DeviceTokenDto, UpdateProfileDto } from './users.dto';
import { QuranPositionDto } from './quran-position.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('me')
export class UsersController {
  constructor(private readonly service: UsersService) {}

  @Get()
  get(@Req() request: AuthRequest) {
    return this.service.me(request.user);
  }

  @Patch()
  update(@Req() request: AuthRequest, @Body() dto: UpdateProfileDto) {
    return this.service.update(request.user, dto);
  }

  @Post('devices')
  registerDevice(@Req() request: AuthRequest, @Body() dto: DeviceTokenDto) {
    return this.service.registerDevice(request.user, dto);
  }

  @Get('quran-position')
  quranPosition(@Req() request: AuthRequest) {
    return this.service.quranPosition(request.user);
  }

  @Patch('quran-position')
  saveQuranPosition(@Req() request: AuthRequest, @Body() dto: QuranPositionDto) {
    return this.service.saveQuranPosition(request.user, dto);
  }
}

