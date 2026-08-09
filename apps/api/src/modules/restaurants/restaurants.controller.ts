import { Controller, Get, Param, Query } from "@nestjs/common";
import { RestaurantsService } from "./restaurants.service";
import { TablesService } from "../tables/tables.service";

@Controller("restaurants")
export class RestaurantsController {
  constructor(
    private readonly restaurants: RestaurantsService,
    private readonly tables: TablesService
  ) {}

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
    @Query("partySize") partySize: number,
    @Query("timezone") timezone?: string,
    @Query("durationMinutes") durationMinutes?: string
  ) {
    return this.restaurants.availability(
      restaurantId,
      date,
      time,
      Number(partySize),
      timezone,
      durationMinutes ? Number(durationMinutes) : undefined
    );
  }

  /** Public floor-plan geometry + real-time table status for guests. */
  @Get(":restaurantId/layout")
  getLayout(@Param("restaurantId") restaurantId: string) {
    return this.tables.getLayout(restaurantId);
  }
}
