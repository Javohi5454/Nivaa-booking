import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class CreateHoldDto {
  @IsString()
  restaurantId!: string;

  @IsInt()
  @Min(1)
  partySize!: number;

  @IsString()
  startsAt!: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(30)
  durationMinutes?: number;

  @IsOptional()
  @IsString()
  tableId?: string;

  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  comment?: string;

  @IsOptional()
  @IsString()
  specialRequests?: string;
}

export class ConfirmBookingDto {
  @IsString()
  holdId!: string;

  @IsOptional()
  @IsString()
  paymentId?: string;
}

export class CancelBookingDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class GuestCancelBookingDto {
  @IsString()
  phone!: string;

  @IsString()
  cancelToken!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class AvailabilityQueryDto {
  @IsString()
  date!: string;

  @IsString()
  time!: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(30)
  durationMinutes?: number;

  @IsInt()
  @Type(() => Number)
  @Min(1)
  partySize!: number;
}
