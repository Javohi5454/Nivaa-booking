import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class CreateQueueEntryDto {
  @IsString()
  restaurantId!: string;

  @IsString()
  phone!: string;

  @IsInt()
  @Min(1)
  partySize!: number;

  @IsString()
  desiredFrom!: string;

  @IsString()
  desiredTo!: string;

  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  @IsString()
  note?: string;
}
