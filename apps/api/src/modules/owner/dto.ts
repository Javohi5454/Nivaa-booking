import { IsIn, IsOptional, IsString } from "class-validator";

export class OwnerBookingsQueryDto {
  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;
}

export class OwnerFloorPlanQueryDto {
  @IsOptional()
  @IsString()
  date?: string;
}

export class OwnerLoadQueryDto {
  @IsOptional()
  @IsString()
  date?: string;
}

export class UpdateOwnerBookingStatusDto {
  @IsString()
  @IsIn(["SEATED", "NO_SHOW"])
  status!: "SEATED" | "NO_SHOW";
}
