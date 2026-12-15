import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateConversationDto {
  @IsString()
  teacherId!: string;

  @IsOptional()
  @IsString()
  recitationId?: string;
}

export class CreateMessageDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  body?: string;

  @IsOptional()
  @IsString()
  audioKey?: string;
}

