import { Controller, Get } from "@nestjs/common";
import { RestaurantsService } from "./restaurants.service";

@Controller("cuisines")
export class CuisinesController {
  constructor(private readonly restaurants: RestaurantsService) {}

  @Get()
  cuisines() {
    return this.restaurants.cuisines();
  }
}
