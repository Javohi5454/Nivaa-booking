import { ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../../shared/prisma.service";

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(tenantId: string | null, from: string, to: string) {
    if (!tenantId) {
      throw new ForbiddenException("Tenant required");
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
      throw new ForbiddenException("Invalid date range");
    }

    return this.prisma.withTenant(tenantId, async (tx) => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const bookingsToday = await tx.booking.count({
        where: {
          createdAt: { gte: todayStart },
          status: { not: "CANCELLED" }
        }
      });

      const cancellationsToday = await tx.booking.count({
        where: {
          createdAt: { gte: todayStart },
          status: "CANCELLED"
        }
      });

      const totalBookings = await tx.booking.count({
        where: {
          createdAt: { gte: fromDate, lte: toDate }
        }
      });

      const avgCheck = await tx.booking.aggregate({
        where: {
          createdAt: { gte: fromDate, lte: toDate },
          status: { in: ["CONFIRMED", "SEATED", "COMPLETED"] }
        },
        _avg: { partySize: true }
      });

      const tables = await tx.restaurantTable.findMany({
        where: { restaurant: { tenantId } },
        select: { id: true, label: true }
      });
      const labelByTableId = new Map(tables.map((t) => [t.id, t.label]));

      const reservationCounts = await tx.bookingTable.groupBy({
        by: ["tableId"],
        where: {
          booking: {
            createdAt: { gte: fromDate, lte: toDate },
            status: { in: ["CONFIRMED", "SEATED", "COMPLETED"] }
          }
        },
        _count: { tableId: true }
      });

      const heatMap = reservationCounts.map((item) => ({
        tableId: item.tableId,
        label: labelByTableId.get(item.tableId) ?? item.tableId.slice(0, 6),
        bookingCount: item._count.tableId
      }));

      // Daily booking series over the selected window (for the dynamics chart).
      const rangeBookings = await tx.booking.findMany({
        where: {
          createdAt: { gte: fromDate, lte: toDate },
          status: { not: "CANCELLED" }
        },
        select: { createdAt: true }
      });
      const dayCounts = new Map<string, number>();
      for (const b of rangeBookings) {
        const d = new Date(b.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
        dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
      }
      const series = Array.from(dayCounts.entries())
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));

      return {
        bookingsToday,
        cancellationsToday,
        occupancyRate: totalBookings > 0 ? Math.round((bookingsToday / Math.max(1, tables.length)) * 100) : 0,
        averageCheck: avgCheck._avg.partySize ? Math.round(avgCheck._avg.partySize) : 0,
        heatMap,
        series
      };
    });
  }
}
