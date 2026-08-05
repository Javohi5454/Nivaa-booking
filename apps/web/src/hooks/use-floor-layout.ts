"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { FloorLayout } from "@/lib/api/types";

/** Public floor layout (geometry + base status) for the guest viewer. */
export function useFloorLayout(restaurantId: string | undefined) {
  return useQuery({
    queryKey: ["floor-layout", restaurantId],
    queryFn: () =>
      apiFetch<FloorLayout>(`/restaurants/${restaurantId}/layout`),
    enabled: Boolean(restaurantId),
    staleTime: 60_000,
  });
}
