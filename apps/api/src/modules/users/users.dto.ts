import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  timeZone?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  dailyGoalMinutes?: number;
}

export class DeviceTokenDto {
  @IsString()
  token!: string;

  @IsIn(['ANDROID', 'IOS', 'WEB'])
  platform!: string;
}

