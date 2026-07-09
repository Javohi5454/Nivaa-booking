import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../shared/prisma.service";

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  async search(filters: {
    city?: string;
    district?: string;
    cuisine?: string;
    partySize?: number;
  }) {
    const restaurants = await this.prisma.asPlatform((tx: any) =>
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
    ) as any[];

    return restaurants.map((restaurant: any) => ({
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      district: restaurant.district,
      city: restaurant.city,
      averageCheck: restaurant.averageCheck,
      cuisines: restaurant.cuisines.map((item: any) => item.cuisine.name)
    }));
  }

  async availability(restaurantId: string, date: string, time: string, partySize: number) {
    if (!date || !time || !partySize) throw new BadRequestException("date, time and partySize are required");
    const startsAt = new Date(`${date}T${time}:00.000Z`);
    if (Number.isNaN(startsAt.getTime())) throw new BadRequestException("Invalid date or time");
    const endsAt = new Date(startsAt.getTime() + 2 * 60 * 60 * 1000);

    const restaurant = await this.prisma.asPlatform((tx: any) =>
      tx.restaurant.findUnique({ where: { id: restaurantId } })
    ) as any;
    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    return this.prisma.withTenant(restaurant.tenantId, async (tx: any) => {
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
          tableId: { in: tables.map((table: any) => table.id) },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
          OR: [
            { booking: { status: { in: ["CONFIRMED", "SEATED"] } } },
            { hold: { status: "ACTIVE", expiresAt: { gt: new Date() } } }
          ]
        },
        select: { tableId: true }
      });
      const busyIds = new Set(busy.map((item: any) => item.tableId));
      const available = tables.find((table: any) => !busyIds.has(table.id));

      return {
        available: Boolean(available),
        tableIds: available ? [available.id] : [],
        alternatives: available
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
