import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { BookingStatus } from "@prisma/client";
import { AuthUser } from "../../shared/auth.guard";
import { PrismaService } from "../../shared/prisma.service";
import { OwnerBookingsQueryDto } from "./dto";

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
