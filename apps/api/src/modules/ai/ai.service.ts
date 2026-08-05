import { ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../../shared/prisma.service";

@Injectable()
export class AiService {
  constructor(private readonly prisma: PrismaService) {}

  async recommend(tenantId: string | null, query: { customerId?: string; budget?: number; district?: string; cuisine?: string; naturalLanguageQuery?: string }) {
    if (!tenantId) {
      throw new ForbiddenException("Tenant required");
    }

    return this.prisma.withTenant(tenantId, async (tx) => {
      const where: Parameters<typeof tx.restaurant.findMany>[0] extends { where?: infer W } ? W : Record<string, unknown> = {
        tenantId,
        status: "ACTIVE"
      };
      if (query.district) {
        where.district = { equals: query.district, mode: "insensitive" };
      }
      if (query.cuisine) {
        where.cuisines = { some: { cuisine: { slug: { equals: query.cuisine, mode: "insensitive" } } } };
      }

      const restaurants = await tx.restaurant.findMany({
        where,
        take: 5,
        include: { cuisines: { include: { cuisine: true } } }
      });

      const recommendations = restaurants.map((restaurant) => {
        const cuisines = restaurant.cuisines.map((c) => c.cuisine.name);
        const matchReasons: string[] = [];

        if (query.cuisine && cuisines.some((c) => c.toLowerCase() === query.cuisine!.toLowerCase())) {
          matchReasons.push("Matches cuisine preference");
        }
        if (query.naturalLanguageQuery) {
          matchReasons.push("Matches your description");
        }
        if (query.budget && restaurant.averageCheck && restaurant.averageCheck <= query.budget) {
          matchReasons.push("Within budget");
        }

        return {
          id: restaurant.id,
          name: restaurant.name,
          averageCheck: restaurant.averageCheck,
          cuisines,
          matchReasons,
          score: matchReasons.length * 20 + Math.random() * 10
        };
      });

      return recommendations.sort((a, b) => b.score - a.score);
    });
  }
}
