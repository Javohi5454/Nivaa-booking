import { Controller, Get, UseGuards, Query, Request } from "@nestjs/common";
import { AiService } from "./ai.service";
import { AuthGuard, AuthUser } from "../../shared/auth.guard";
import { RecommendationQueryDto } from "./dto";
import type { Request as ExpressRequest } from "express";

@Controller("ai")
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get("recommendations")
  @UseGuards(AuthGuard)
  recommendations(@Request() req: ExpressRequest & { user: AuthUser }, @Query() query: RecommendationQueryDto) {
    return this.ai.recommend(req.user.tenantId, query);
  }
}
