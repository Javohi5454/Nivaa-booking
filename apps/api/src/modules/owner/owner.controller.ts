import { Body, Controller, Get, Param, Patch, Query, Request, UseGuards } from "@nestjs/common";
import type { Request as ExpressRequest } from "express";
import { AuthGuard, AuthUser } from "../../shared/auth.guard";
import { OwnerBookingsQueryDto, OwnerFloorPlanQueryDto, OwnerLoadQueryDto, UpdateOwnerBookingStatusDto } from "./dto";
import { OwnerService } from "./owner.service";

@Controller("owner")
export class OwnerController {
  constructor(private readonly owner: OwnerService) {}

  @Get("me")
  @UseGuards(AuthGuard)
  me(@Request() req: ExpressRequest & { user: AuthUser }) {
    return this.owner.me(req.user);
  }

  @Get("bookings")
  @UseGuards(AuthGuard)
  bookings(@Request() req: ExpressRequest & { user: AuthUser }, @Query() query: OwnerBookingsQueryDto) {
    return this.owner.listBookings(req.user, query);
  }

  @Get("floor-plan")
  @UseGuards(AuthGuard)
  floorPlan(@Request() req: ExpressRequest & { user: AuthUser }, @Query() query: OwnerFloorPlanQueryDto) {
    return this.owner.floorPlan(req.user, query);
  }

  @Get("load")
  @UseGuards(AuthGuard)
  load(@Request() req: ExpressRequest & { user: AuthUser }, @Query() query: OwnerLoadQueryDto) {
    return this.owner.load(req.user, query);
  }

  @Patch("bookings/:id/status")
  @UseGuards(AuthGuard)
  updateBookingStatus(
    @Request() req: ExpressRequest & { user: AuthUser },
    @Param("id") id: string,
    @Body() dto: UpdateOwnerBookingStatusDto
  ) {
    return this.owner.updateBookingStatus(req.user, id, dto.status);
  }
}
