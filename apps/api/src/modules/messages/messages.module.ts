import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { StorageModule } from '../storage/storage.module';

@Module({ imports: [AuthModule, StorageModule], controllers: [MessagesController], providers: [MessagesService] })
export class MessagesModule {}

