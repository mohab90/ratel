import { ArrayMinSize, IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ApplicationStatus } from '@prisma/client';

export class CreateTeacherApplicationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  displayName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bio?: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  narrations!: string[];

  @IsBoolean()
  acceptsTasmee!: boolean;

  @IsBoolean()
  acceptsTajweed!: boolean;
}

export class ReviewApplicationDto {
  @IsEnum(ApplicationStatus)
  status!: ApplicationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class ApplicationUploadDto {
  @IsIn(['audio/aac', 'audio/mp4', 'audio/ogg', 'audio/opus', 'audio/mpeg', 'audio/webm', 'application/pdf', 'image/jpeg', 'image/png'])
  contentType!: string;

  @IsIn(['RECITATION_SAMPLE', 'TAJWEED_SAMPLE', 'CREDENTIAL'])
  kind!: string;

  @IsInt()
  @Min(1)
  @Max(20 * 1024 * 1024)
  size!: number;
}

export class AttachApplicationFileDto {
  @IsString()
  storageKey!: string;

  @IsIn(['RECITATION_SAMPLE', 'TAJWEED_SAMPLE', 'CREDENTIAL'])
  kind!: string;
}

