import { IsArray, IsInt, IsNumber, IsOptional, IsString, IsUUID, Min } from "class-validator";

export class TableDto {
  @IsString()
  id!: string;

  @IsString()
  label!: string;

  @IsString()
  shape!: string;

  @IsString()
  status!: string;

  @IsNumber()
  x!: number;

  @IsNumber()
  y!: number;

  @IsOptional()
  @IsNumber()
  width?: number;

  @IsOptional()
  @IsNumber()
  height?: number;

  @IsOptional()
  @IsNumber()
  rotation?: number;

  @IsInt()
  @Min(1)
  capacityMin!: number;

  @IsInt()
  @Min(1)
  capacityMax!: number;

  @IsOptional()
  @IsUUID()
  zoneId?: string;
}

export class UpdateFloorLayoutDto {
  @IsInt()
  version!: number;

  @IsArray()
  tables!: TableDto[];
}

export class FloorLayoutQueryDto {
  @IsString()
  floorId!: string;
}
