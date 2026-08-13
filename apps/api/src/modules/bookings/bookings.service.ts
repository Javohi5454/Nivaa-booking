import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { getBookingDurationMinutes, parseBookingStartsAt } from "../../shared/booking-time";
import { normalizePhone } from "../../shared/phone";
import { PrismaService } from "../../shared/prisma.service";
import { RedisService } from "../../shared/redis.service";

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService
  ) {}

  async availability(restaurantId: string, query: { date: string; time: string; partySize: number; timezone?: string; durationMinutes?: number }) {
    if (!query.date || !query.time || !query.partySize) {
      throw new BadRequestException("date, time and partySize are required");
    }
    const startsAt = parseBookingStartsAt(`${query.date}T${query.time}:00`, query.timezone);
    const durationMinutes = getBookingDurationMinutes(query.durationMinutes);
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60 * 1000);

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
          capacityMax: { gte: query.partySize }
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
      const available = tables.find((table) => !busyIds.has(table.id));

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

  async createHold(dto: { restaurantId: string; partySize: number; startsAt: string; timezone?: string; durationMinutes?: number; tableId?: string; customerId?: string; comment?: string; specialRequests?: string; firstName?: string; lastName?: string; phone?: string }, idempotencyKey: string) {
    const startsAt = parseBookingStartsAt(dto.startsAt, dto.timezone);
    const durationMinutes = getBookingDurationMinutes(dto.durationMinutes);
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60 * 1000);

    const restaurant = await this.prisma.asPlatform((tx) =>
      tx.restaurant.findUnique({
        where: { id: dto.restaurantId },
        select: { id: true, tenantId: true }
      })
    );
    if (!restaurant || restaurant.id !== dto.restaurantId) {
      throw new NotFoundException("Restaurant not found");
    }
    const tenantId = restaurant.tenantId;

    // Idempotency check: return existing hold if this key was already used
    const existing = await this.prisma.withTenant(tenantId, async (tx) => {
      return tx.bookingHold.findFirst({
        where: { idempotencyKey, restaurantId: dto.restaurantId },
        include: { tables: true }
      });
    });
    if (existing) {
      return {
        id: existing.id,
        status: existing.status,
        expiresAt: existing.expiresAt.toISOString(),
        depositRequired: false,
        tableId: existing.tables?.[0]?.tableId ?? null
      };
    }

    const lockKey = `hold:${dto.restaurantId}:${startsAt.toISOString()}:${dto.tableId ?? "auto"}`;
    const lock = await this.redis.lock(lockKey, 5000);
    if (!lock) {
      throw new ConflictException("Too many concurrent requests, try again");
    }

    try {
      return this.prisma.withTenant(tenantId, async (tx) => {
        // Double-check inside lock to handle race with idempotency
        const doubleCheck = await tx.bookingHold.findFirst({
          where: { idempotencyKey, restaurantId: dto.restaurantId },
          include: { tables: true }
        });
        if (doubleCheck) {
          return {
            id: doubleCheck.id,
            status: doubleCheck.status,
            expiresAt: doubleCheck.expiresAt.toISOString(),
            depositRequired: false,
            tableId: doubleCheck.tables?.[0]?.tableId ?? null
          };
        }

        const restaurant2 = await tx.restaurant.findUnique({ where: { id: dto.restaurantId } });
        if (!restaurant2 || restaurant2.status !== "ACTIVE") {
          throw new NotFoundException("Restaurant not found");
        }

        const tables = await tx.restaurantTable.findMany({
          where: {
            restaurantId: dto.restaurantId,
            status: { not: "UNAVAILABLE" },
            capacityMax: { gte: dto.partySize },
            id: dto.tableId
          },
          orderBy: [{ capacityMax: "asc" }, { label: "asc" }]
        });

        if (dto.tableId && tables.length === 0) {
          throw new BadRequestException("Selected table is not available for this party size");
        }

        const busy = await tx.bookingTable.findMany({
          where: {
            tenantId,
            tableId: { in: tables.map((t) => t.id) },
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
        const available = tables.find((t) => !busyIds.has(t.id));
        if (!available) {
          throw new ConflictException("No tables available for requested time");
        }

        // Resolve the guest customer by phone (create or reuse). Booking.customerId
        // is required, so anonymous guests need a Customer record to confirm later.
        let customerId: string | null = dto.customerId ?? null;
        const phone = dto.phone ? normalizePhone(dto.phone) : undefined;
        if (!customerId && phone) {
          const existingCustomer = await tx.customer.findFirst({
            where: { tenantId, phone }
          });
          if (existingCustomer) {
            customerId = existingCustomer.id;
          } else {
            const created = await tx.customer.create({
              data: {
                tenantId,
                firstName: dto.firstName || "Гость",
                lastName: dto.lastName,
                phone
              }
            });
            customerId = created.id;
          }
        }

        const hold = await tx.bookingHold.create({
          data: {
            tenantId,
            restaurantId: dto.restaurantId,
            customerId,
            partySize: dto.partySize,
            startsAt,
            endsAt,
            status: "ACTIVE",
            idempotencyKey,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000)
          }
        });

        await tx.bookingTable.create({
          data: {
            tenantId,
            bookingId: null,
            holdId: hold.id,
            tableId: available.id,
            startsAt,
            endsAt
          }
        });

        return {
          id: hold.id,
          status: hold.status,
          expiresAt: hold.expiresAt.toISOString(),
          depositRequired: false,
          tableId: available.id
        };
      });
    } finally {
      await lock.release();
    }
  }

  async confirm(dto: { holdId: string; paymentId?: string }) {
    const holdRef = await this.prisma.asPlatform((tx) =>
      tx.bookingHold.findUnique({ where: { id: dto.holdId } })
    );
    if (!holdRef) {
      throw new NotFoundException("Hold not found");
    }
    const tenantId = holdRef.tenantId;

    return this.prisma.withTenant(tenantId, async (tx) => {
      const hold = await tx.bookingHold.findUnique({ where: { id: dto.holdId } });
      if (!hold || hold.tenantId !== tenantId) {
        throw new NotFoundException("Hold not found");
      }
      if (hold.status !== "ACTIVE") {
        throw new BadRequestException("Hold is not active");
      }
      if (hold.expiresAt < new Date()) {
        throw new BadRequestException("Hold expired");
      }
      if (!hold.customerId) {
        throw new BadRequestException("Guest contact is required to confirm");
      }

      const bookingNumber = `BK-${hold.id.slice(0, 8).toUpperCase()}`;
      const qrToken = randomUUID();
      const cancelToken = randomUUID();

      const booking = await tx.booking.create({
        data: {
          tenantId,
          restaurantId: hold.restaurantId,
          customerId: hold.customerId,
          partySize: hold.partySize,
          startsAt: hold.startsAt,
          endsAt: hold.endsAt,
          status: "CONFIRMED",
          bookingNumber,
          qrToken,
          cancelToken
        }
      });

      await tx.bookingTable.updateMany({
        where: { holdId: hold.id },
        data: { bookingId: booking.id, holdId: null }
      });

      await tx.bookingHold.update({
        where: { id: hold.id },
        data: { status: "CONSUMED" }
      });

      return {
        id: booking.id,
        bookingNumber,
        status: booking.status,
        startsAt: booking.startsAt.toISOString(),
        endsAt: booking.endsAt.toISOString(),
        partySize: booking.partySize,
        cancelToken,
        qrToken,
        cancelUrl: `/bookings/${booking.id}/cancel`,
        calendarUrl: `data:text/calendar,BOOKING:${booking.id}`
      };
    });
  }

  async listByPhone(phoneInput: string) {
    const phone = normalizePhone(phoneInput);
    if (!phone) {
      throw new BadRequestException("phone is required");
    }

    const bookings = await this.prisma.asPlatform((tx) =>
      tx.booking.findMany({
        where: {
          customer: { phone }
        },
        include: {
          restaurant: {
            select: {
              id: true,
              name: true,
              slug: true,
              district: true,
              city: true
            }
          },
          tables: {
            include: {
              table: {
                select: {
                  id: true,
                  label: true
                }
              }
            }
          }
        },
        orderBy: { startsAt: "desc" }
      })
    );

    const now = new Date();
    const items = bookings.map((booking) => ({
      id: booking.id,
      bookingNumber: booking.bookingNumber,
      status: booking.status,
      startsAt: booking.startsAt.toISOString(),
      endsAt: booking.endsAt.toISOString(),
      partySize: booking.partySize,
      cancelToken: booking.cancelToken,
      restaurant: booking.restaurant,
      table: booking.tables[0]?.table
        ? {
            id: booking.tables[0].table.id,
            label: booking.tables[0].table.label
          }
        : null
    }));

    return {
      phone,
      upcoming: items.filter((booking) => new Date(booking.startsAt) >= now && booking.status !== "CANCELLED"),
      past: items.filter((booking) => new Date(booking.startsAt) < now || booking.status === "CANCELLED"),
      message: items.length === 0 ? "Броней на этот номер не найдено" : undefined
    };
  }

  async guestCancel(bookingId: string, dto: { phone: string; cancelToken: string; reason?: string }) {
    const phone = normalizePhone(dto.phone);
    const cancelToken = dto.cancelToken.trim();
    if (!phone || !cancelToken) {
      throw new BadRequestException("phone and cancelToken are required");
    }

    const bookingRef = await this.prisma.asPlatform((tx) =>
      tx.booking.findFirst({
        where: {
          id: bookingId,
          cancelToken,
          customer: { phone }
        },
        select: {
          id: true,
          tenantId: true,
          status: true,
          startsAt: true
        }
      })
    );
    if (!bookingRef) {
      throw new NotFoundException("Booking not found");
    }

    return this.prisma.withTenant(bookingRef.tenantId, async (tx) => {
      const booking = await tx.booking.findFirst({
        where: {
          id: bookingId,
          cancelToken,
          customer: { phone }
        }
      });
      if (!booking) {
        throw new NotFoundException("Booking not found");
      }
      if (booking.status !== "CONFIRMED" || booking.startsAt <= new Date()) {
        throw new BadRequestException("Booking cannot be cancelled");
      }

      await tx.bookingTable.deleteMany({ where: { bookingId } });

      await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date()
        }
      });

      return { success: true };
    });
  }

  async cancel(userId: string, tenantId: string | null, bookingId: string, _dto: { reason?: string }) {
    if (!tenantId) {
      throw new ForbiddenException("Tenant required");
    }

    return this.prisma.withTenant(tenantId, async (tx) => {
      const booking = await tx.booking.findUnique({ where: { id: bookingId } });
      if (!booking || booking.tenantId !== tenantId) {
        throw new NotFoundException("Booking not found");
      }
      if (!["CONFIRMED", "SEATED"].includes(booking.status)) {
        throw new BadRequestException("Booking cannot be cancelled");
      }

      await tx.bookingTable.deleteMany({ where: { bookingId } });

      await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date()
        }
      });

      return { success: true };
    });
  }
}
