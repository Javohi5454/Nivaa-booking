import { IsString } from "class-validator";

export class DashboardQueryDto {
  @IsString()
  from!: string;

  @IsString()
  to!: string;
}
