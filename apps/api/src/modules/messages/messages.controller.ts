import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { CreateConversationDto, CreateMessageDto } from './messages.dto';
import { MessagesService } from './messages.service';

@ApiTags('Messages')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(private readonly service: MessagesService) {}

  @Get('conversations')
  conversations(@Req() request: AuthRequest) {
    return this.service.conversations(request.user);
  }

  @Post('conversations')
  create(@Req() request: AuthRequest, @Body() dto: CreateConversationDto) {
    return this.service.createConversation(request.user, dto);
  }

  @Get('conversations/:id')
  messages(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.service.messages(request.user, id);
  }

  @Post('conversations/:id')
  send(@Req() request: AuthRequest, @Param('id') id: string, @Body() dto: CreateMessageDto) {
    return this.service.send(request.user, id, dto);
  }

  @Post('conversations/:id/audio-upload-url')
  audioUploadUrl(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.service.audioUploadUrl(request.user, id);
  }
}
