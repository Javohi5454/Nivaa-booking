import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../shared/prisma.service";

@Injectable()
export class QueueService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, tenantId: string | null, dto: { restaurantId: string; phone: string; partySize: number; desiredFrom: string; desiredTo: string; customerId?: string; note?: string }) {
    if (!tenantId) {
      throw new ForbiddenException("Tenant required");
    }

    const desiredFrom = new Date(dto.desiredFrom);
    const desiredTo = new Date(dto.desiredTo);
    if (Number.isNaN(desiredFrom.getTime()) || Number.isNaN(desiredTo.getTime())) {
      throw new BadRequestException("Invalid desiredFrom or desiredTo");
    }
    if (desiredTo <= desiredFrom) {
      throw new BadRequestException("desiredTo must be after desiredFrom");
    }

    return this.prisma.withTenant(tenantId, async (tx) => {
      const restaurant = await tx.restaurant.findUnique({ where: { id: dto.restaurantId } });
      if (!restaurant || restaurant.status !== "ACTIVE") {
        throw new NotFoundException("Restaurant not found");
      }

      const entry = await tx.queueEntry.create({
        data: {
          tenantId,
          restaurantId: dto.restaurantId,
          customerId: dto.customerId ?? "",
          partySize: dto.partySize,
          desiredFrom,
          desiredTo,
          status: "WAITING",
          offerExpiresAt: new Date(desiredTo.getTime() + 30 * 60 * 1000)
        }
      });

      return {
        id: entry.id,
        status: entry.status,
        position: 0,
        estimatedWaitMinutes: 15,
        expiresAt: entry.offerExpiresAt?.toISOString()
      };
    });
  }
}
