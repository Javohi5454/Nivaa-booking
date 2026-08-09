"use client";

import { useMutation } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api/client";
import type { Booking, BookingHold } from "@/lib/api/types";

let idempotencyCounter = 0;

function genKey(): string {
  idempotencyCounter += 1;
  return `${Date.now()}-${idempotencyCounter}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export interface HoldInput {
  restaurantId: string;
  partySize: number;
  startsAt: string;
  timezone?: string;
  durationMinutes?: number;
  tableId?: string;
  comment?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

/** Create a 5-minute race-safe booking hold. Throws on 409 Conflict. */
export function useCreateHold() {
  return useMutation({
    mutationFn: async (input: HoldInput) => {
      const result = await apiFetch<BookingHold>("/bookings/holds", {
        method: "POST",
        headers: { "Idempotency-Key": genKey() },
        body: JSON.stringify(input),
      });
      return result;
    },
  });
}

/** Confirm a held booking. Throws on 409 Conflict. */
export function useConfirmBooking() {
  return useMutation({
    mutationFn: async (holdId: string) => {
      const result = await apiFetch<Booking>("/bookings/confirm", {
        method: "POST",
        headers: { "Idempotency-Key": genKey() },
        body: JSON.stringify({ holdId }),
      });
      return result;
    },
  });
}

export function isConflictError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 409;
}
