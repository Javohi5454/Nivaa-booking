import { IsEnum, IsOptional, IsString } from "class-validator";

export class WebhookBodyDto {
  @IsString()
  transaction!: string;

  @IsEnum(["PAYME", "CLICK", "UZCARD", "HUMO"])
  provider!: string;

  @IsOptional()
  @IsString()
  signature?: string;
}
