import { Controller, Get, UseGuards, Query, Request } from "@nestjs/common";
import { AnalyticsService } from "./analytics.service";
import { AuthGuard } from "../../shared/auth.guard";

@Controller("analytics")
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get("dashboard")
  @UseGuards(AuthGuard)
  dashboard(@Request() req: any, @Query() query: { from: string; to: string }) {
    return this.analytics.dashboard(req.user.tenantId, query.from, query.to);
  }
}
