import { Controller, Get, Param, Query } from "@nestjs/common";
import { RestaurantsService } from "./restaurants.service";

@Controller("restaurants")
export class RestaurantsController {
  constructor(private readonly restaurants: RestaurantsService) {}

  @Get()
  search(
    @Query("city") city?: string,
    @Query("district") district?: string,
    @Query("cuisine") cuisine?: string,
    @Query("partySize") partySize?: string
  ) {
    return this.restaurants.search({
      city,
      district,
      cuisine,
      partySize: partySize ? Number(partySize) : undefined
    });
  }

  @Get(":restaurantId/availability")
  availability(
    @Param("restaurantId") restaurantId: string,
    @Query("date") date: string,
    @Query("time") time: string,
    @Query("partySize") partySize: number
  ) {
    return this.restaurants.availability(restaurantId, date, time, partySize);
  }
}

