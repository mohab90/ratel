import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsPhoneNumber, IsString, Length, Matches } from 'class-validator';
import { Section } from '@prisma/client';

export class RequestOtpDto {
  @IsPhoneNumber()
  phone!: string;
}

export class VerifyOtpDto {
  @IsPhoneNumber()
  phone!: string;

  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;

  @IsOptional()
  @IsString()
  @Length(2, 100)
  name?: string;

  @IsOptional()
  @IsEnum(Section)
  section?: Section;

  @IsOptional()
  @IsBoolean()
  isAdult?: boolean;
}

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}

