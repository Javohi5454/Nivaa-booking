import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../shared/prisma.service";
import { randomUUID } from "node:crypto";
import * as crypto from "node:crypto";

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async handleWebhook(provider: string, body: Record<string, unknown>, signature: string | undefined, _ip: string) {
    const secret = process.env[`PAYMENT_${provider}_SECRET`];
    if (!secret) {
      throw new BadRequestException("Provider not configured");
    }

    if (!signature) {
      throw new BadRequestException("Missing signature");
    }

    const payload = JSON.stringify(body);
    const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    if (expected !== signature) {
      throw new BadRequestException("Invalid signature");
    }

    const tId = body.tenantId as string | undefined;
    if (!tId) {
      throw new BadRequestException("Missing tenantId");
    }

    return this.prisma.withTenant(tId, async (tx) => {
      const payment = await tx.payment.create({
        data: {
          tenantId: tId,
          bookingId: (body.bookingId as string | undefined) ?? "",
          providerId: (body.providerId as string | undefined) ?? "",
          amount: (body.amount as number | undefined) ?? 0,
          currency: (body.currency as string | undefined) ?? "UZS",
          status: "SUCCEEDED",
          idempotencyKey: (body.transaction as string | undefined) ?? randomUUID(),
          externalId: (body.transaction as string | null | undefined) ?? null,
          rawResponse: body as Prisma.InputJsonValue
        }
      });

      return { received: true, paymentId: payment.id };
    });
  }
}
