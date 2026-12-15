import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ImmediateController } from './immediate.controller';
import { ImmediateService } from './immediate.service';
import { LiveAudioModule } from '../live-audio/live-audio.module';

@Module({ imports: [AuthModule, LiveAudioModule], controllers: [ImmediateController], providers: [ImmediateService] })
export class ImmediateModule {}

