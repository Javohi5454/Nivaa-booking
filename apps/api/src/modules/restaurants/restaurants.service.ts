import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { getBookingDurationMinutes, parseBookingStartsAt } from "../../shared/booking-time";
import { PrismaService } from "../../shared/prisma.service";

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  async cuisines() {
    return this.prisma.asPlatform((tx) =>
      tx.cuisine.findMany({
        select: {
          slug: true,
          name: true
        },
        orderBy: { name: "asc" }
      })
    );
  }

  async search(filters: {
    city?: string;
    district?: string;
    cuisine?: string;
    partySize?: number;
  }) {
    const restaurants = await this.prisma.asPlatform((tx) =>
      tx.restaurant.findMany({
        where: {
          status: "ACTIVE",
          city: filters.city ? { equals: filters.city, mode: "insensitive" } : undefined,
          district: filters.district ? { equals: filters.district, mode: "insensitive" } : undefined,
          cuisines: filters.cuisine
            ? { some: { cuisine: { slug: { equals: filters.cuisine, mode: "insensitive" } } } }
            : undefined,
          tables: filters.partySize ? { some: { capacityMax: { gte: filters.partySize } } } : undefined
        },
        include: { cuisines: { include: { cuisine: true } } },
        orderBy: { name: "asc" },
        take: 50
      })
    );

    return restaurants.map((restaurant) => {
      const settings = (restaurant.settings ?? {}) as {
        imageUrl?: string;
        priceSegment?: string;
      };
      return {
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
        district: restaurant.district,
        city: restaurant.city,
        averageCheck: restaurant.averageCheck,
        photo: settings.imageUrl ?? null,
        priceSegment: settings.priceSegment ?? null,
        cuisines: restaurant.cuisines.map((item) => item.cuisine.name)
      };
    });
  }

  async availability(restaurantId: string, date: string, time: string, partySize: number, timezone?: string, durationMinutes?: number) {
    if (!date || !time || !partySize) throw new BadRequestException("date, time and partySize are required");
    const startsAt = parseBookingStartsAt(`${date}T${time}:00`, timezone);
    const bookingDurationMinutes = getBookingDurationMinutes(durationMinutes);
    const endsAt = new Date(startsAt.getTime() + bookingDurationMinutes * 60 * 1000);

    const restaurant = await this.prisma.asPlatform((tx) =>
      tx.restaurant.findUnique({ where: { id: restaurantId } })
    );
    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    return this.prisma.withTenant(restaurant.tenantId, async (tx) => {
      const tables = await tx.restaurantTable.findMany({
        where: {
          restaurantId,
          status: { not: "UNAVAILABLE" },
          capacityMax: { gte: partySize }
        },
        orderBy: [{ capacityMax: "asc" }, { label: "asc" }]
      });
      const busy = await tx.bookingTable.findMany({
        where: {
          tenantId: restaurant.tenantId,
          tableId: { in: tables.map((table) => table.id) },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
          OR: [
            { booking: { status: { in: ["CONFIRMED", "SEATED"] } } },
            { hold: { status: "ACTIVE", expiresAt: { gt: new Date() } } }
          ]
        },
        select: { tableId: true }
      });
      const busyIds = new Set(busy.map((item) => item.tableId));
      const availableIds = tables
        .filter((table) => !busyIds.has(table.id))
        .map((table) => table.id);

      return {
        available: availableIds.length > 0,
        tableIds: availableIds,
        alternatives:
          availableIds.length > 0
            ? []
            : [
                {
                  startsAt: new Date(startsAt.getTime() + 30 * 60 * 1000).toISOString(),
                  tableIds: []
                }
              ]
      };
    });
  }
}
