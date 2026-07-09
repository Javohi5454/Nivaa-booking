import { Controller, Get, Param, Put, Body, UseGuards } from "@nestjs/common";
import { TablesService } from "./tables.service";
import { AuthGuard } from "../../shared/auth.guard";
import { UpdateFloorLayoutDto } from "./dto";

@Controller("admin/restaurants")
export class TablesController {
  constructor(private readonly tables: TablesService) {}

  @Get(":restaurantId/layout")
  @UseGuards(AuthGuard)
  getLayout(@Param("restaurantId") restaurantId: string) {
    return this.tables.getLayout(restaurantId);
  }

  @Put(":restaurantId/layout")
  @UseGuards(AuthGuard)
  updateLayout(@Param("restaurantId") restaurantId: string, @Body() dto: UpdateFloorLayoutDto) {
    return this.tables.updateLayout(restaurantId, dto);
  }
}
