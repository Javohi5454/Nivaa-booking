import { ConflictException, NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { PrismaService } from "../../shared/prisma.service";
import { TablesService } from "./tables.service";

// Mock transaction client factory
function createMockTx() {
  return {
    restaurantTable: { findMany: jest.fn(), update: jest.fn(), create: jest.fn(), deleteMany: jest.fn() },
    restaurant: { findUnique: jest.fn(), updateMany: jest.fn() },
    zone: { findMany: jest.fn() }
  };
}

describe("TablesService", () => {
  let service: TablesService;
  let mockTx: ReturnType<typeof createMockTx>;

  const mockRestaurant = { id: "rest-1", tenantId: "tenant-1", layoutVersion: 3 };
  const defaultZone = { id: "zone-1" };
  const mockTableDto = {
    id: "table-1", label: "T1", shape: "RECTANGLE", status: "FREE",
    x: 100, y: 200, width: 80, height: 80, rotation: 0,
    capacityMin: 2, capacityMax: 4, zoneId: "zone-1"
  };

  beforeEach(async () => {
    mockTx = createMockTx();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TablesService,
        {
          provide: PrismaService,
          useValue: {
            asPlatform: jest.fn().mockImplementation(async (fn: (tx: unknown) => unknown) => fn(mockTx)),
            withTenant: jest.fn().mockImplementation(async (_tid: string, fn: (tx: unknown) => unknown) => fn(mockTx))
          }
        }
      ]
    }).compile();

    service = module.get<TablesService>(TablesService);
  });

  afterEach(() => { jest.clearAllMocks(); });

  describe("getLayout", () => {
    it("should return layout with tables when restaurant exists", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurantTable.findMany.mockResolvedValue([
        { id: "table-1", label: "T1", shape: "RECTANGLE", status: "FREE",
          x: 100, y: 200, width: 80, height: 80, rotation: 0,
          capacityMin: 2, capacityMax: 4, zoneId: "zone-1", restaurantId: "rest-1" }
      ]);

      const result = await service.getLayout("rest-1");

      expect(result.restaurantId).toBe("rest-1");
      expect(result.layoutVersion).toBe(3);
      expect(result.tables).toHaveLength(1);
      expect(result.tables[0].id).toBe("table-1");
    });

    it("should throw NotFoundException when restaurant does not exist", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(null);
      await expect(service.getLayout("non-existent")).rejects.toThrow(NotFoundException);
    });
  });

  describe("updateLayout — optimistic concurrency conflict", () => {
    it("should succeed when version matches", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurant.updateMany.mockResolvedValue({ count: 1 });
      mockTx.restaurantTable.findMany.mockResolvedValue([]);
      mockTx.zone.findMany.mockResolvedValue([defaultZone]);

      const result = await service.updateLayout("rest-1", { version: 3, tables: [mockTableDto] });

      expect(result.success).toBe(true);
      expect(result.version).toBe(4);
      expect(mockTx.restaurant.updateMany).toHaveBeenCalledWith({
        where: { id: "rest-1", layoutVersion: 3 },
        data: { layoutVersion: { increment: 1 } }
      });
    });

    it("should throw 409 Conflict when version does not match", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurant.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.updateLayout("rest-1", { version: 2, tables: [mockTableDto] })
      ).rejects.toThrow(ConflictException);
    });

    // Step 1.2: two concurrent PUTs with same version — one 200, second 409
    it("should throw 409 when two concurrent PUTs race — second one loses", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurant.updateMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 0 });
      mockTx.restaurantTable.findMany.mockResolvedValue([]);
      mockTx.zone.findMany.mockResolvedValue([defaultZone]);

      const [r1, r2] = await Promise.allSettled([
        service.updateLayout("rest-1", { version: 3, tables: [mockTableDto] }),
        service.updateLayout("rest-1", { version: 3, tables: [mockTableDto] })
      ]);

      expect(r1.status).toBe("fulfilled");
      if (r1.status === "fulfilled") expect(r1.value.success).toBe(true);
      expect(r2.status).toBe("rejected");
      if (r2.status === "rejected") expect(r2.reason).toBeInstanceOf(ConflictException);
    });

    it("should throw NotFoundException when restaurant not found", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(null);
      await expect(
        service.updateLayout("non-existent", { version: 1, tables: [] })
      ).rejects.toThrow(NotFoundException);
    });

    it("should throw NotFoundException when no zones exist", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurant.updateMany.mockResolvedValue({ count: 1 });
      mockTx.restaurantTable.findMany.mockResolvedValue([]);
      mockTx.zone.findMany.mockResolvedValue([]);

      await expect(
        service.updateLayout("rest-1", { version: 3, tables: [mockTableDto] })
      ).rejects.toThrow(NotFoundException);
    });
  });
});

