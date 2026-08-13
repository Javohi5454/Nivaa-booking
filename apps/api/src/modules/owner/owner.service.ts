import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { BookingStatus } from "@prisma/client";
import { AuthUser } from "../../shared/auth.guard";
import { PrismaService } from "../../shared/prisma.service";
import { OwnerBookingsQueryDto, OwnerFloorPlanQueryDto, OwnerLoadQueryDto } from "./dto";

type OwnerContext = {
  userId: string;
  tenantId: string;
  restaurantId: string;
  restaurantName: string;
  role: "OWNER" | "ADMIN";
};

const OWNER_ALLOWED_ROLES = new Set(["owner", "admin"]);
const OWNER_MANAGED_STATUSES: BookingStatus[] = ["CONFIRMED", "SEATED", "NO_SHOW"];

@Injectable()
export class OwnerService {
  constructor(private readonly prisma: PrismaService) {}

  async me(user: AuthUser) {
    return this.resolveOwnerContext(user);
  }

  async listBookings(user: AuthUser, query: OwnerBookingsQueryDto) {
    const ctx = await this.resolveOwnerContext(user);
    const from = query.from ? new Date(query.from) : startOfToday();
    const to = query.to ? new Date(query.to) : endOfToday();
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new ForbiddenException("Invalid date range");
    }

    const requestedStatus = query.status?.trim().toUpperCase() as BookingStatus | undefined;
    const statusFilter =
      requestedStatus && OWNER_MANAGED_STATUSES.includes(requestedStatus)
        ? requestedStatus
        : undefined;
    const search = query.search?.trim();

    const bookings = await this.prisma.withTenant(ctx.tenantId, (tx) =>
      tx.booking.findMany({
        where: {
          restaurantId: ctx.restaurantId,
          startsAt: { gte: from, lte: to },
          status: statusFilter ?? { in: OWNER_MANAGED_STATUSES },
          OR: search
            ? [
                { bookingNumber: { contains: search, mode: "insensitive" } },
                { customer: { firstName: { contains: search, mode: "insensitive" } } },
                { customer: { lastName: { contains: search, mode: "insensitive" } } },
                { customer: { phone: { contains: search, mode: "insensitive" } } }
              ]
            : undefined
        },
        include: {
          customer: true,
          tables: { include: { table: true } }
        },
        orderBy: { startsAt: "asc" }
      })
    );

    return {
      restaurant: {
        id: ctx.restaurantId,
        name: ctx.restaurantName
      },
      range: {
        from: from.toISOString(),
        to: to.toISOString()
      },
      bookings: bookings.map((booking) => ({
        id: booking.id,
        bookingNumber: booking.bookingNumber,
        guestName: [booking.customer.firstName, booking.customer.lastName].filter(Boolean).join(" "),
        guestPhone: booking.customer.phone,
        startsAt: booking.startsAt.toISOString(),
        endsAt: booking.endsAt.toISOString(),
        partySize: booking.partySize,
        status: booking.status,
        tables: booking.tables.map((link) => ({
          id: link.table.id,
          label: link.table.label
        }))
      }))
    };
  }

  async updateBookingStatus(user: AuthUser, bookingId: string, status: "SEATED" | "NO_SHOW") {
    const ctx = await this.resolveOwnerContext(user);

    const booking = await this.prisma.withTenant(ctx.tenantId, (tx) =>
      tx.booking.findFirst({
        where: {
          id: bookingId,
          restaurantId: ctx.restaurantId
        },
        include: {
          customer: true,
          tables: { include: { table: true } }
        }
      })
    );
    if (!booking) {
      throw new NotFoundException("Booking not found");
    }

    const updated = await this.prisma.withTenant(ctx.tenantId, (tx) =>
      tx.booking.update({
        where: { id: bookingId },
        data: { status },
        include: {
          customer: true,
          tables: { include: { table: true } }
        }
      })
    );

    return {
      id: updated.id,
      bookingNumber: updated.bookingNumber,
      guestName: [updated.customer.firstName, updated.customer.lastName].filter(Boolean).join(" "),
      guestPhone: updated.customer.phone,
      startsAt: updated.startsAt.toISOString(),
      endsAt: updated.endsAt.toISOString(),
      partySize: updated.partySize,
      status: updated.status,
      tables: updated.tables.map((link) => ({
        id: link.table.id,
        label: link.table.label
      }))
    };
  }

  async floorPlan(user: AuthUser, query: OwnerFloorPlanQueryDto) {
    const ctx = await this.resolveOwnerContext(user);
    const date = query.date?.trim() || new Date().toISOString().slice(0, 10);
    const from = new Date(`${date}T00:00:00.000Z`);
    const to = new Date(`${date}T23:59:59.999Z`);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new ForbiddenException("Invalid date");
    }

    const [restaurant, tableBookings] = await this.prisma.withTenant(ctx.tenantId, async (tx) => {
      const restaurantWithTables = await tx.restaurant.findFirst({
        where: { id: ctx.restaurantId },
        select: {
          id: true,
          name: true,
          layoutVersion: true,
          tables: { orderBy: { label: "asc" } }
        }
      });

      const bookings = await tx.bookingTable.findMany({
        where: {
          table: { restaurantId: ctx.restaurantId },
          startsAt: { lte: to },
          endsAt: { gte: from },
          booking: { status: { in: ["CONFIRMED", "SEATED"] } }
        },
        include: {
          table: true,
          booking: { include: { customer: true } }
        },
        orderBy: { startsAt: "asc" }
      });

      return [restaurantWithTables, bookings] as const;
    });

    if (!restaurant) {
      throw new NotFoundException("Owner restaurant not found");
    }

    return {
      restaurant: {
        id: ctx.restaurantId,
        name: ctx.restaurantName
      },
      date,
      layoutVersion: restaurant.layoutVersion,
      tables: restaurant.tables.map((table) => ({
        id: table.id,
        label: table.label,
        shape: table.shape,
        status: table.status,
        x: Number(table.x),
        y: Number(table.y),
        width: Number(table.width),
        height: Number(table.height),
        rotation: Number(table.rotation),
        capacityMin: table.capacityMin,
        capacityMax: table.capacityMax,
        zoneId: table.zoneId
      })),
      tableBookings: tableBookings.map((link) => ({
        tableId: link.tableId,
        booking: link.booking
          ? {
              id: link.booking.id,
              bookingNumber: link.booking.bookingNumber,
              guestName: [link.booking.customer.firstName, link.booking.customer.lastName].filter(Boolean).join(" "),
              guestPhone: link.booking.customer.phone,
              startsAt: link.booking.startsAt.toISOString(),
              endsAt: link.booking.endsAt.toISOString(),
              partySize: link.booking.partySize,
              status: link.booking.status
            }
          : null
      }))
    };
  }

  async load(user: AuthUser, query: OwnerLoadQueryDto) {
    const ctx = await this.resolveOwnerContext(user);
    const date = query.date?.trim() || new Date().toISOString().slice(0, 10);
    const dayStart = new Date(`${date}T00:00:00+05:00`);
    const dayEnd = new Date(`${date}T23:59:59.999+05:00`);
    if (Number.isNaN(dayStart.getTime()) || Number.isNaN(dayEnd.getTime())) {
      throw new ForbiddenException("Invalid date");
    }

    const [tableCount, bookingLinks] = await this.prisma.withTenant(ctx.tenantId, async (tx) => {
      const tables = await tx.restaurantTable.count({
        where: { restaurantId: ctx.restaurantId, status: { not: "UNAVAILABLE" } }
      });
      const links = await tx.bookingTable.findMany({
        where: {
          table: { restaurantId: ctx.restaurantId },
          startsAt: { lte: dayEnd },
          endsAt: { gte: dayStart },
          booking: { status: { in: ["CONFIRMED", "SEATED"] } }
        },
        select: {
          tableId: true,
          startsAt: true,
          endsAt: true,
          bookingId: true
        }
      });
      return [tables, links] as const;
    });

    const slots = [];
    for (let hour = 10; hour <= 23; hour += 1) {
      for (const minute of [0, 30]) {
        const startsAt = new Date(`${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+05:00`);
        const endsAt = new Date(startsAt.getTime() + 30 * 60 * 1000);
        const occupiedTableIds = new Set(
          bookingLinks
            .filter((link) => link.startsAt < endsAt && link.endsAt > startsAt)
            .map((link) => link.tableId)
        );
        const bookingIds = new Set(
          bookingLinks
            .filter((link) => link.startsAt < endsAt && link.endsAt > startsAt)
            .map((link) => link.bookingId)
            .filter(Boolean)
        );

        slots.push({
          label: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
          startsAt: startsAt.toISOString(),
          occupiedTables: occupiedTableIds.size,
          bookingCount: bookingIds.size,
          occupancyRate: tableCount > 0 ? Math.round((occupiedTableIds.size / tableCount) * 100) : 0
        });
      }
    }

    return {
      restaurant: {
        id: ctx.restaurantId,
        name: ctx.restaurantName
      },
      date,
      tableCount,
      peak: slots.reduce((max, slot) => (slot.occupancyRate > max.occupancyRate ? slot : max), slots[0]),
      slots
    };
  }

  private async resolveOwnerContext(user: AuthUser): Promise<OwnerContext> {
    if (!user.tenantId) {
      throw new ForbiddenException("Tenant owner access required");
    }
    const tenantId = user.tenantId;

    const account = await this.prisma.asPlatform((tx) =>
      tx.user.findUnique({
        where: { id: user.sub },
        include: { roles: { include: { role: true } } }
      })
    );
    if (!account || account.tenantId !== tenantId || account.status !== "ACTIVE") {
      throw new ForbiddenException("Owner access required");
    }

    const roleNames = account.roles.map((item) => item.role.name.toLowerCase());
    const allowedRole = roleNames.find((role) => OWNER_ALLOWED_ROLES.has(role));
    if (!allowedRole) {
      throw new ForbiddenException("Owner access required");
    }

    const restaurant = await this.prisma.asPlatform((tx) =>
      tx.restaurant.findFirst({
        where: { tenantId, status: "ACTIVE" },
        select: { id: true, name: true },
        orderBy: { createdAt: "asc" }
      })
    );
    if (!restaurant) {
      throw new NotFoundException("Owner restaurant not found");
    }

    return {
      userId: account.id,
      tenantId,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      role: allowedRole === "owner" ? "OWNER" : "ADMIN"
    };
  }
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfToday() {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}
