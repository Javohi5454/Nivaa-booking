import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../shared/prisma.service";

@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  async getLayout(restaurantId: string) {
    const restaurant = await this.prisma.asPlatform((tx: any) =>
      tx.restaurant.findUnique({ where: { id: restaurantId } })
    ) as any;
    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    return this.prisma.withTenant(restaurant.tenantId, async (tx: any) => {
      const tables = await tx.restaurantTable.findMany({
        where: { restaurantId },
        include: { table: true }
      });

      return {
        restaurantId,
        layoutVersion: "1",
        tables: tables.map((t: any) => ({
          id: t.table.id,
          label: t.table.label,
          shape: t.table.shape,
          status: t.table.status,
          x: Number(t.x),
          y: Number(t.y),
          width: Number(t.width ?? 80),
          height: Number(t.height ?? 80),
          rotation: Number(t.rotation ?? 0),
          capacityMin: t.table.capacityMin,
          capacityMax: t.table.capacityMax
        }))
      };
    });
  }

  async updateLayout(restaurantId: string, dto: { version: number; tables: any[] }) {
    const restaurant = await this.prisma.asPlatform((tx: any) =>
      tx.restaurant.findUnique({ where: { id: restaurantId } })
    ) as any;
    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    const current = await this.prisma.withTenant(restaurant.tenantId, async (tx: any) => {
      const tables = await tx.restaurantTable.findMany({ where: { restaurantId } });
      return tables.length > 0 ? 2 : 1;
    }) as number;

    if (dto.version !== current) {
      throw new ConflictException("Layout version mismatch, reload and try again");
    }

    return this.prisma.withTenant(restaurant.tenantId, async (tx: any) => {
      await tx.$transaction(async (innerTx: any) => {
        await innerTx.restaurantTable.deleteMany({ where: { restaurantId } });

        for (const table of dto.tables) {
          const dbTable = await innerTx.table.upsert({
            where: { id: table.id },
            create: {
              id: table.id,
              restaurantId,
              label: table.label,
              shape: table.shape,
              status: table.status,
              capacityMin: table.capacityMin,
              capacityMax: table.capacityMax,
              version: 0
            },
            update: {
              label: table.label,
              shape: table.shape,
              status: table.status,
              capacityMin: table.capacityMin,
              capacityMax: table.capacityMax
            }
          });

          await innerTx.restaurantTable.create({
            data: {
              tenantId: restaurant.tenantId,
              restaurantId,
              tableId: dbTable.id,
              x: table.x,
              y: table.y,
              width: table.width,
              height: table.height,
              rotation: table.rotation
            }
          });
        }
      });

      return { success: true, version: current + 1 };
    });
  }
}
