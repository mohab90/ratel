import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { BookingsService } from './bookings.service';
import { CreateBookingDto, CreateScheduleDto } from './bookings.dto';
import { LiveAudioService } from '../live-audio/live-audio.service';

@ApiTags('Bookings')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class BookingsController {
  constructor(
    private readonly bookings: BookingsService,
    private readonly liveAudio: LiveAudioService
  ) {}

  @Post('teacher/schedules')
  createSchedule(@Req() request: AuthRequest, @Body() dto: CreateScheduleDto) {
    return this.bookings.createSchedule(request.user, dto);
  }

  @Get('teacher/schedules')
  schedules(@Req() request: AuthRequest) {
    return this.bookings.schedules(request.user);
  }

  @Get('teachers/:id/availability')
  availability(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.bookings.availability(request.user, id);
  }

  @Get('bookings')
  mine(@Req() request: AuthRequest) {
    return this.bookings.mine(request.user);
  }

  @Post('bookings')
  book(@Req() request: AuthRequest, @Body() dto: CreateBookingDto) {
    return this.bookings.book(request.user, dto);
  }

  @Post('bookings/:id/cancel')
  cancel(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.bookings.cancel(request.user, id);
  }

  @Post('bookings/:id/live-session')
  liveSession(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.liveAudio.joinBooking(request.user, id);
  }
}

