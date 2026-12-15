import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { LiveAudioModule } from '../live-audio/live-audio.module';

@Module({
  imports: [AuthModule, LiveAudioModule],
  controllers: [BookingsController],
  providers: [BookingsService]
})
export class BookingsModule {}

