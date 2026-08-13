import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { AnalyticsController } from "./modules/analytics/analytics.controller";
import { AnalyticsService } from "./modules/analytics/analytics.service";
import { AiController } from "./modules/ai/ai.controller";
import { AiService } from "./modules/ai/ai.service";
import { AuthController } from "./modules/auth/auth.controller";
import { AuthService } from "./modules/auth/auth.service";
import { BookingsController } from "./modules/bookings/bookings.controller";
import { BookingsService } from "./modules/bookings/bookings.service";
import { HealthController } from "./modules/health/health.controller";
import { PaymentsController } from "./modules/payments/payments.controller";
import { PaymentsService } from "./modules/payments/payments.service";
import { OwnerController } from "./modules/owner/owner.controller";
import { OwnerService } from "./modules/owner/owner.service";
import { QueueController } from "./modules/queue/queue.controller";
import { QueueService } from "./modules/queue/queue.service";
import { CuisinesController } from "./modules/restaurants/cuisines.controller";
import { RestaurantsController } from "./modules/restaurants/restaurants.controller";
import { RestaurantsService } from "./modules/restaurants/restaurants.service";
import { TablesController } from "./modules/tables/tables.controller";
import { TablesService } from "./modules/tables/tables.service";
import { PrismaService } from "./shared/prisma.service";
import { RedisService } from "./shared/redis.service";
import { SeedService } from "./shared/seed.service";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.register({})
  ],
  controllers: [
    HealthController,
    AuthController,
    CuisinesController,
    RestaurantsController,
    BookingsController,
    OwnerController,
    TablesController,
    QueueController,
    PaymentsController,
    AnalyticsController,
    AiController
  ],
  providers: [
    PrismaService,
    RedisService,
    SeedService,
    AuthService,
    RestaurantsService,
    BookingsService,
    OwnerService,
    TablesService,
    QueueService,
    PaymentsService,
    AnalyticsService,
    AiService
  ]
})
export class AppModule {}
