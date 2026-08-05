import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { TableShape, TableStatus } from "@prisma/client";
import { PrismaService } from "../../shared/prisma.service";
import { TableDto } from "./dto";

@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  async getLayout(restaurantId: string) {
    const restaurant = await this.prisma.asPlatform((tx) =>
      tx.restaurant.findUnique({
        where: { id: restaurantId },
        select: { id: true, tenantId: true, layoutVersion: true }
      })
    );
    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    return this.prisma.withTenant(restaurant.tenantId, async (tx) => {
      const tables = await tx.restaurantTable.findMany({
        where: { restaurantId },
        orderBy: { label: "asc" }
      });

      return {
        restaurantId,
        layoutVersion: restaurant.layoutVersion,
        tables: tables.map((t) => ({
          id: t.id,
          label: t.label,
          shape: t.shape,
          status: t.status,
          x: Number(t.x),
          y: Number(t.y),
          width: Number(t.width),
          height: Number(t.height),
          rotation: Number(t.rotation),
          capacityMin: t.capacityMin,
          capacityMax: t.capacityMax,
          zoneId: t.zoneId
        }))
      };
    });
  }

  async updateLayout(restaurantId: string, dto: { version: number; tables: TableDto[] }) {
    const restaurant = await this.prisma.asPlatform((tx) =>
      tx.restaurant.findUnique({
        where: { id: restaurantId },
        select: { id: true, tenantId: true, layoutVersion: true }
      })
    );
    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    // Atomic optimistic concurrency: update layoutVersion only if it matches
    const updated = await this.prisma.asPlatform((tx) =>
      tx.restaurant.updateMany({
        where: { id: restaurantId, layoutVersion: dto.version },
        data: { layoutVersion: { increment: 1 } }
      })
    );

    if (updated.count === 0) {
      throw new ConflictException("Layout version mismatch, reload and try again");
    }

    return this.prisma.withTenant(restaurant.tenantId, async (tx) => {
      // Get existing table IDs for this restaurant
      const existingTables = await tx.restaurantTable.findMany({
        where: { restaurantId },
        select: { id: true }
      });
      const existingIds = new Set(existingTables.map((t) => t.id));

      // Get the default zone if none specified
      const zones = await tx.zone.findMany({
        where: { restaurantId },
        select: { id: true },
        orderBy: { name: "asc" },
        take: 1
      });
      const defaultZoneId = zones[0]?.id;
      if (!defaultZoneId) {
        throw new NotFoundException("No zone found for this restaurant. Create a zone first.");
      }

      const incomingIds = new Set(dto.tables.map((t) => t.id));
      const idsToDelete = [...existingIds].filter((id) => !incomingIds.has(id));

      // Delete tables that are no longer in the layout
      if (idsToDelete.length > 0) {
        await tx.restaurantTable.deleteMany({
          where: { id: { in: idsToDelete }, restaurantId }
        });
      }

      // Upsert each table from the DTO
      for (const table of dto.tables) {
        const zoneId = table.zoneId ?? defaultZoneId;

        if (existingIds.has(table.id)) {
          await tx.restaurantTable.update({
            where: { id: table.id },
            data: {
              label: table.label,
              shape: table.shape as TableShape,
              status: table.status as TableStatus,
              x: table.x,
              y: table.y,
              width: table.width ?? 80,
              height: table.height ?? 80,
              rotation: table.rotation ?? 0,
              capacityMin: table.capacityMin,
              capacityMax: table.capacityMax,
              zoneId
            }
          });
        } else {
          await tx.restaurantTable.create({
            data: {
              id: table.id,
              tenantId: restaurant.tenantId,
              restaurantId,
              zoneId,
              label: table.label,
              shape: table.shape as TableShape,
              status: table.status as TableStatus,
              x: table.x,
              y: table.y,
              width: table.width ?? 80,
              height: table.height ?? 80,
              rotation: table.rotation ?? 0,
              capacityMin: table.capacityMin,
              capacityMax: table.capacityMax
            }
          });
        }
      }

      return { success: true, version: dto.version + 1 };
    });
  }
}
