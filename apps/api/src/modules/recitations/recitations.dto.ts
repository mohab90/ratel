import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UploadUrlDto {
  @IsIn(['audio/aac', 'audio/mp4', 'audio/ogg', 'audio/opus', 'audio/mpeg', 'audio/webm'])
  contentType!: string;

  @IsInt()
  @Min(1)
  @Max(50 * 1024 * 1024)
  size!: number;
}

export class CreateRecitationDto {
  @IsString()
  teacherId!: string;

  @IsInt()
  @Min(1)
  @Max(114)
  surahFrom!: number;

  @IsInt()
  @Min(1)
  @Max(114)
  surahTo!: number;

  @IsInt()
  @Min(1)
  ayahFrom!: number;

  @IsInt()
  @Min(1)
  ayahTo!: number;

  @IsString()
  storageKey!: string;

  @IsIn(['audio/aac', 'audio/mp4', 'audio/ogg', 'audio/opus', 'audio/mpeg', 'audio/webm'])
  mimeType!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  duration?: number;
}

export class FeedbackDto {
  @IsIn(['GOOD', 'IMPROVE', 'REPEAT_PART', 'REPEAT_ALL'])
  verdict!: string;

  @IsInt()
  @Min(1)
  @Max(114)
  ayahSurah!: number;

  @IsInt()
  @Min(1)
  ayahNumber!: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;

  @IsOptional()
  @IsString()
  audioKey?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  startMs?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  endMs?: number;
}

