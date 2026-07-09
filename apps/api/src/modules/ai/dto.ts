import { IsInt, IsOptional, IsString } from "class-validator";

export class RecommendationQueryDto {
  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  @IsInt()
  budget?: number;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  cuisine?: string;

  @IsOptional()
  @IsString()
  naturalLanguageQuery?: string;
}
