import { ConflictException, BadRequestException, NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { PrismaService } from "../../shared/prisma.service";
import { RedisService } from "../../shared/redis.service";
import { BookingsService } from "./bookings.service";

function createMockTx() {
  return {
    bookingHold: { findFirst: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
    booking: { findFirst: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
    restaurant: { findUnique: jest.fn() },
    restaurantTable: { findMany: jest.fn() },
    bookingTable: { findMany: jest.fn(), create: jest.fn(), updateMany: jest.fn(), deleteMany: jest.fn() },
    customer: { findFirst: jest.fn(), create: jest.fn() }
  };
}

function createMockLock() {
  return { value: "lock-1", release: jest.fn() };
}

describe("BookingsService", () => {
  let service: BookingsService;
  let mockTx: ReturnType<typeof createMockTx>;
  let mockLock: ReturnType<typeof createMockLock>;
  let redis: RedisService;

  const tenantId = "tenant-1";
  const userId = "user-1";
  const mockRestaurant = { id: "rest-1", tenantId, status: "ACTIVE" };
  const mockTable = { id: "table-1", capacityMin: 2, capacityMax: 4, status: "FREE" };

  beforeEach(async () => {
    mockTx = createMockTx();
    mockLock = createMockLock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        {
          provide: PrismaService,
          useValue: {
            asPlatform: jest.fn().mockImplementation(async (fn: (tx: unknown) => unknown) => fn(mockTx)),
            withTenant: jest.fn().mockImplementation(async (_tid: string, fn: (tx: unknown) => unknown) => fn(mockTx))
          }
        },
        {
          provide: RedisService,
          useValue: { lock: jest.fn().mockResolvedValue(mockLock) }
        }
      ]
    }).compile();

    service = module.get<BookingsService>(BookingsService);
    redis = module.get<RedisService>(RedisService);
  });

  afterEach(() => { jest.clearAllMocks(); });

  describe("availability", () => {
    it("should return available=true when table is free", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurantTable.findMany.mockResolvedValue([mockTable]);
      mockTx.bookingTable.findMany.mockResolvedValue([]);

      const result = await service.availability("rest-1", {
        date: "2026-07-20", time: "19:00", partySize: 2
      });
      expect(result.available).toBe(true);
      expect(result.tableIds).toContain("table-1");
    });

    it("should return available=false when all tables busy", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurantTable.findMany.mockResolvedValue([mockTable]);
      mockTx.bookingTable.findMany.mockResolvedValue([{ tableId: "table-1" }]);

      const result = await service.availability("rest-1", {
        date: "2026-07-20", time: "19:00", partySize: 2
      });
      expect(result.available).toBe(false);
      expect(result.alternatives.length).toBeGreaterThan(0);
    });

    it("should throw BadRequest on missing params", async () => {
      await expect(
        service.availability("rest-1", { date: "", time: "19:00", partySize: 2 })
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe("createHold", () => {
    const dto = { restaurantId: "rest-1", partySize: 2, startsAt: "2026-07-20T19:00:00.000Z", customerId: "cust-1" };

    it("should throw NotFoundException when restaurant missing", async () => {
      mockTx.restaurant.findUnique.mockResolvedValue(null);
      await expect(service.createHold(dto, "key-1")).rejects.toThrow(NotFoundException);
    });

    it("should return existing hold on repeated idempotencyKey", async () => {
      const h = { id: "hold-1", status: "ACTIVE", expiresAt: new Date(Date.now() + 300000), tenantId, tables: [{ tableId: "table-1" }] };
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.bookingHold.findFirst.mockResolvedValue(h);
      const result = await service.createHold(dto, "same-key");
      expect(redis.lock).not.toHaveBeenCalled();
      expect(result.id).toBe("hold-1");
    });

    it("should create hold when idempotencyKey is new", async () => {
      mockTx.bookingHold.findFirst.mockResolvedValue(null);
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurantTable.findMany.mockResolvedValue([mockTable]);
      mockTx.bookingTable.findMany.mockResolvedValue([]);
      mockTx.bookingHold.create.mockResolvedValue({ id: "hold-new", status: "ACTIVE", expiresAt: new Date(Date.now() + 300000) });
      const result = await service.createHold(dto, "new-key");
      expect(redis.lock).toHaveBeenCalled();
      expect(result.id).toBe("hold-new");
    });

    it("should use selected table and duration when provided", async () => {
      mockTx.bookingHold.findFirst.mockResolvedValue(null);
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurantTable.findMany.mockResolvedValue([mockTable]);
      mockTx.bookingTable.findMany.mockResolvedValue([]);
      mockTx.bookingHold.create.mockResolvedValue({ id: "hold-new", status: "ACTIVE", expiresAt: new Date(Date.now() + 300000) });
      await service.createHold({ ...dto, tableId: "table-1", durationMinutes: 90 }, "new-key");

      expect(mockTx.restaurantTable.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id: "table-1" })
        })
      );
      expect(mockTx.bookingHold.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            endsAt: expect.any(Date)
          })
        })
      );
      const createArg = mockTx.bookingHold.create.mock.calls[0][0];
      expect(createArg.data.endsAt.getTime() - createArg.data.startsAt.getTime()).toBe(90 * 60 * 1000);
    });

    it("should throw ConflictException when no tables available", async () => {
      mockTx.bookingHold.findFirst.mockResolvedValue(null);
      mockTx.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockTx.restaurantTable.findMany.mockResolvedValue([mockTable]);
      mockTx.bookingTable.findMany.mockResolvedValue([{ tableId: "table-1" }]);
      await expect(service.createHold(dto, "new-key")).rejects.toThrow(ConflictException);
    });
  });

  describe("confirm", () => {
    const activeHold = { id: "hold-1", tenantId, restaurantId: "rest-1", customerId: "cust-1", partySize: 2, startsAt: new Date(), endsAt: new Date(Date.now() + 7200000), status: "ACTIVE", expiresAt: new Date(Date.now() + 300000) };

    it("should confirm a valid hold", async () => {
      mockTx.bookingHold.findUnique.mockResolvedValue(activeHold);
      mockTx.booking.create.mockResolvedValue({
        id: "book-1",
        bookingNumber: "BK-HOLD-1",
        status: "CONFIRMED",
        startsAt: activeHold.startsAt,
        endsAt: activeHold.endsAt,
        partySize: activeHold.partySize,
        qrToken: "qr-1",
        cancelToken: "cancel-1"
      });
      const result = await service.confirm({ holdId: "hold-1" });
      expect(result.id).toBe("book-1");
      expect(mockTx.bookingHold.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: "CONSUMED" } }));
    });

    it("should throw NotFoundException when hold not found", async () => {
      mockTx.bookingHold.findUnique.mockResolvedValue(null);
      await expect(service.confirm({ holdId: "nonexistent" })).rejects.toThrow(NotFoundException);
    });

    it("should throw BadRequestException when hold expired", async () => {
      mockTx.bookingHold.findUnique.mockResolvedValue({ ...activeHold, expiresAt: new Date(Date.now() - 1000) });
      await expect(service.confirm({ holdId: "hold-1" })).rejects.toThrow(BadRequestException);
    });
  });

  describe("listByPhone", () => {
    it("should return bookings grouped by upcoming and past", async () => {
      const upcomingStart = new Date(Date.now() + 3600000);
      const pastStart = new Date(Date.now() - 3600000);
      mockTx.booking.findMany.mockResolvedValue([
        {
          id: "book-upcoming",
          bookingNumber: "BK-UP",
          status: "CONFIRMED",
          startsAt: upcomingStart,
          endsAt: new Date(upcomingStart.getTime() + 7200000),
          partySize: 2,
          cancelToken: "cancel-up",
          restaurant: { id: "rest-1", name: "Demo", slug: "demo", district: "Yunusabad", city: "Tashkent" },
          tables: [{ table: { id: "table-1", label: "Стол 1" } }]
        },
        {
          id: "book-past",
          bookingNumber: "BK-PAST",
          status: "COMPLETED",
          startsAt: pastStart,
          endsAt: new Date(pastStart.getTime() + 7200000),
          partySize: 2,
          cancelToken: "cancel-past",
          restaurant: { id: "rest-1", name: "Demo", slug: "demo", district: "Yunusabad", city: "Tashkent" },
          tables: []
        }
      ]);

      const result = await service.listByPhone("+998901234567");
      expect(result.upcoming).toHaveLength(1);
      expect(result.past).toHaveLength(1);
      expect(result.upcoming[0].cancelToken).toBe("cancel-up");
    });
  });

  describe("guestCancel", () => {
    const futureBooking = {
      id: "book-1",
      tenantId,
      status: "CONFIRMED",
      startsAt: new Date(Date.now() + 3600000)
    };

    it("should cancel a future confirmed guest booking by phone and cancelToken", async () => {
      mockTx.booking.findFirst.mockResolvedValue(futureBooking);
      const result = await service.guestCancel("book-1", { phone: "+998901234567", cancelToken: "token-1" });
      expect(result.success).toBe(true);
      expect(mockTx.booking.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: "CANCELLED", cancelledAt: expect.any(Date) } }));
    });

    it("should throw NotFoundException when phone or token do not match", async () => {
      mockTx.booking.findFirst.mockResolvedValue(null);
      await expect(service.guestCancel("book-1", { phone: "+998901234567", cancelToken: "wrong" })).rejects.toThrow(NotFoundException);
    });

    it("should throw BadRequestException for past booking", async () => {
      mockTx.booking.findFirst.mockResolvedValue({ ...futureBooking, startsAt: new Date(Date.now() - 1000) });
      await expect(service.guestCancel("book-1", { phone: "+998901234567", cancelToken: "token-1" })).rejects.toThrow(BadRequestException);
    });
  });

  describe("cancel", () => {
    const activeBooking = { id: "book-1", tenantId, status: "CONFIRMED" };

    it("should cancel a confirmed booking", async () => {
      mockTx.booking.findUnique.mockResolvedValue(activeBooking);
      const result = await service.cancel(userId, tenantId, "book-1", {});
      expect(result.success).toBe(true);
      expect(mockTx.booking.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: "CANCELLED", cancelledAt: expect.any(Date) } }));
    });

    it("should throw BadRequestException for non-cancellable status", async () => {
      mockTx.booking.findUnique.mockResolvedValue({ ...activeBooking, status: "HOLD" });
      await expect(service.cancel(userId, tenantId, "book-1", {})).rejects.toThrow(BadRequestException);
    });

    it("should throw NotFoundException when booking not found", async () => {
      mockTx.booking.findUnique.mockResolvedValue(null);
      await expect(service.cancel(userId, tenantId, "nonexistent", {})).rejects.toThrow(NotFoundException);
    });
  });
});
