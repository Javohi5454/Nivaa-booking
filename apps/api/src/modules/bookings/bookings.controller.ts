import {
  Controller,
  Get,
  Param,
  Post,
  Body,
  UseGuards,
  Request,
  Headers,
  Delete,
  Query,
  BadRequestException
} from "@nestjs/common";
import { BookingsService } from "./bookings.service";
import { CreateHoldDto, ConfirmBookingDto, CancelBookingDto, AvailabilityQueryDto } from "./dto";
import { AuthGuard, AuthUser } from "../../shared/auth.guard";
import type { Request as ExpressRequest } from "express";

@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get("restaurants/:restaurantId/availability")
  availability(@Param("restaurantId") restaurantId: string, @Query() query: AvailabilityQueryDto) {
    return this.bookings.availability(restaurantId, query);
  }

  @Post("holds")
  createHold(@Body() dto: CreateHoldDto, @Headers("idempotency-key") idempotencyKey: string) {
    if (!idempotencyKey) {
      throw new BadRequestException("Missing Idempotency-Key header");
    }
    return this.bookings.createHold(dto, idempotencyKey);
  }

  @Post("confirm")
  confirm(@Body() dto: ConfirmBookingDto) {
    return this.bookings.confirm(dto);
  }

  @Delete(":id")
  @UseGuards(AuthGuard)
  cancel(@Request() req: ExpressRequest & { user: AuthUser }, @Param("id") id: string, @Body() dto: CancelBookingDto) {
    return this.bookings.cancel(req.user.sub, req.user.tenantId, id, dto);
  }
}
