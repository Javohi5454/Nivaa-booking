import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);
  constructor(private readonly prisma: PrismaService) {}

  async seed() {
    this.logger.log("Seeding demo data...");
    await this.prisma.asPlatform(async (tx: any) => {
      const tenant = await tx.tenant.upsert({
        where: { slug: "demo" },
        update: {},
        create: {
          slug: "demo",
          name: "Demo Restaurant",
          status: "ACTIVE"
        }
      });

      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          email: "owner@demo.com",
          firstName: "Demo",
          status: "ACTIVE",
          passwordHash: null
        }
      });

      await tx.role.upsert({
        where: { id: "owner-role" },
        update: {},
        create: {
          id: "owner-role",
          tenantId: tenant.id,
          name: "owner",
          description: "Restaurant owner"
        }
      });

      return { tenantId: tenant.id, userId: user.id };
    });
    this.logger.log("Seeding completed");
  }
}
