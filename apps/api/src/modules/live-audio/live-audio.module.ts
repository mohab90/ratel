import { Module } from '@nestjs/common';
import { LiveAudioService } from './live-audio.service';

@Module({
  providers: [LiveAudioService],
  exports: [LiveAudioService]
})
export class LiveAudioModule {}
