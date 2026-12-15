import { IsDateString, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateGroupDto {
  @IsString()
  @MaxLength(120)
  title!: string;

  @IsString()
  level!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  topic?: string;

  @IsInt()
  @Min(2)
  @Max(100)
  capacity!: number;

  @IsInt()
  @Min(0)
  @Max(6)
  weekday!: number;

  @IsString()
  startsAtLocal!: string;

  @IsInt()
  @Min(15)
  @Max(180)
  durationMinutes!: number;

  @IsString()
  timeZone!: string;

  @IsDateString()
  startsOn!: string;
}

