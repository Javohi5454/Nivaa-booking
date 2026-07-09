import { Controller, Get, UseGuards, Query, Request } from "@nestjs/common";
import { AiService } from "./ai.service";
import { AuthGuard } from "../../shared/auth.guard";
import { RecommendationQueryDto } from "./dto";

@Controller("ai")
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get("recommendations")
  @UseGuards(AuthGuard)
  recommendations(@Request() req: any, @Query() query: RecommendationQueryDto) {
    return this.ai.recommend(req.user.tenantId, query);
  }
}
