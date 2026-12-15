import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { CreateRecitationDto, FeedbackDto, UploadUrlDto } from './recitations.dto';
import { RecitationsService } from './recitations.service';

@ApiTags('Recitations')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('recitations')
export class RecitationsController {
  constructor(private readonly recitations: RecitationsService) {}

  @Post('upload-url')
  uploadUrl(@Req() request: AuthRequest, @Body() dto: UploadUrlDto) {
    return this.recitations.createUploadUrl(request.user, dto);
  }

  @Post()
  create(@Req() request: AuthRequest, @Body() dto: CreateRecitationDto) {
    return this.recitations.create(request.user, dto);
  }

  @Get()
  list(@Req() request: AuthRequest) {
    return this.recitations.list(request.user);
  }

  @Get(':id')
  details(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.recitations.details(request.user, id);
  }

  @Post(':id/open')
  open(@Req() request: AuthRequest, @Param('id') id: string) {
    return this.recitations.open(request.user, id);
  }

  @Post(':id/feedback')
  feedback(
    @Req() request: AuthRequest,
    @Param('id') id: string,
    @Body() dto: FeedbackDto
  ) {
    return this.recitations.addFeedback(request.user, id, dto);
  }
}
