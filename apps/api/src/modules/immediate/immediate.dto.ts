import { IsInt, IsString, Max, Min } from 'class-validator';

export class ImmediateRequestDto {
  @IsString()
  teacherId!: string;

  @IsInt()
  @Min(1)
  @Max(114)
  surahNumber!: number;

  @IsInt()
  @Min(1)
  ayahFrom!: number;

  @IsInt()
  @Min(1)
  ayahTo!: number;
}

