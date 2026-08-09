"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { AvailabilityResponse } from "@/lib/api/types";

export interface AvailabilityParams {
  restaurantId?: string;
  date?: string;
  time?: string;
  partySize: number;
  timezone?: string;
  durationMinutes?: number;
}

/** Per-slot table availability; `tableIds` = tables you can book for this slot. */
export function useAvailability(params: AvailabilityParams) {
  const { restaurantId, date, time, partySize, timezone, durationMinutes } = params;
  const enabled = Boolean(restaurantId && date && time && partySize > 0);

  return useQuery({
    queryKey: ["availability", restaurantId, date, time, partySize, durationMinutes, timezone],
    queryFn: () =>
      apiFetch<AvailabilityResponse>(`/restaurants/${restaurantId}/availability`, {
        params: { date: date!, time: time!, partySize, timezone, durationMinutes },
      }),
    enabled,
    staleTime: 30_000,
  });
}
