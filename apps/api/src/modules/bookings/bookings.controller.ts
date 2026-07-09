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
import { AuthGuard } from "../../shared/auth.guard";

@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get("restaurants/:restaurantId/availability")
  availability(@Param("restaurantId") restaurantId: string, @Query() query: AvailabilityQueryDto) {
    return this.bookings.availability(restaurantId, query);
  }

  @Post("holds")
  @UseGuards(AuthGuard)
  createHold(@Request() req: any, @Body() dto: CreateHoldDto, @Headers("idempotency-key") idempotencyKey: string) {
    if (!idempotencyKey) {
      throw new BadRequestException("Missing Idempotency-Key header");
    }
    return this.bookings.createHold(req.user.sub, req.user.tenantId, dto, idempotencyKey);
  }

  @Post("confirm")
  @UseGuards(AuthGuard)
  confirm(@Request() req: any, @Body() dto: ConfirmBookingDto) {
    return this.bookings.confirm(req.user.sub, req.user.tenantId, dto);
  }

  @Delete(":id")
  @UseGuards(AuthGuard)
  cancel(@Request() req: any, @Param("id") id: string, @Body() dto: CancelBookingDto) {
    return this.bookings.cancel(req.user.sub, req.user.tenantId, id, dto);
  }
}
