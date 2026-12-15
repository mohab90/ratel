import { IsDateString, IsEnum, IsString } from 'class-validator';
import { ServiceType } from '@prisma/client';

export class CreateBookingDto {
  @IsString()
  slotId!: string;
}

export class CreateScheduleDto {
  @IsEnum(ServiceType)
  serviceType!: ServiceType;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;
}

