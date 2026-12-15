import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class AccountActionDto {
  @IsIn(['ACTIVE', 'SUSPENDED'])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class ResolveReportDto {
  @IsIn(['INVESTIGATING', 'RESOLVED', 'DISMISSED'])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

