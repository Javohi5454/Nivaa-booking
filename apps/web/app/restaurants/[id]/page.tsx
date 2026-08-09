"use client";

import { useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import type { Restaurant } from "@/lib/api/types";
import { useFloorLayout } from "@/src/hooks/use-floor-layout";
import { useAvailability } from "@/src/hooks/use-availability";
import { useBookingStore } from "@/src/lib/booking-store";
import { defaultDate, defaultTime } from "@/src/lib/slots";
import { Header } from "@/src/components/site/Header";
import { Footer } from "@/src/components/site/Footer";
import { FloorPlanViewer } from "@/src/components/floor-plan/FloorPlanViewer";
import { BookingPanel } from "@/src/components/booking/BookingPanel";
import type { TablePresentation, FloorTable } from "@/lib/api/types";

function Legend() {
  const items: { label: string; cls: string }[] = [
    { label: "Свободен", cls: "border border-brand-gold/60 bg-card" },
    { label: "Выбран", cls: "bg-brand-terracotta ring-2 ring-brand-terracotta/30" },
    { label: "Занят", cls: "bg-muted opacity-60" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span className={`inline-block h-4 w-6 rounded ${item.cls}`} /> {item.label}
        </span>
      ))}
    </div>
  );
}

export default function RestaurantFloorPlanPage() {
  const params = useParams<{ id: string }>();
  const restaurantId = params.id;
  const initialized = useRef(false);

  const {
    date,
    time,
    partySize,
    selectedTableId,
    setDate,
    setTime,
    setPartySize,
    selectTable,
    setStep,
  } = useBookingStore();

  const { data: layout, isLoading: layoutLoading } = useFloorLayout(restaurantId);

  const { data: availability, refetch: refetchAvailability } = useAvailability({
    restaurantId,
    date,
    time,
    partySize,
  });

  const { data: restaurants } = useQuery({
    queryKey: ["restaurants"],
    queryFn: () => apiFetch<Restaurant[]>("/restaurants"),
    staleTime: 60_000,
    enabled: Boolean(restaurantId),
  });
  const restaurant = restaurants?.find((r) => r.id === restaurantId);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    setDate(defaultDate());
    setTime(defaultTime());
    setPartySize(2);
  }, [setDate, setTime, setPartySize]);

  const availabilityLoaded = Boolean(availability);
  const availableIds = availability?.tableIds ?? [];

  const presentationOf = (table: FloorTable): TablePresentation => {
    if (table.id && table.id === selectedTableId) return "selected";
    if (!availabilityLoaded) return "available";
    return availableIds.includes(table.id ?? "") ? "available" : "unavailable";
  };

  const onSelectTable = (tableId: string) => {
    if (availabilityLoaded && availableIds.includes(tableId)) {
      selectTable(tableId);
      setStep("table");
    } else {
      setStep("slot");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        {/* Hero band */}
        <section className="border-b border-border/60 bg-espresso text-cream">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            <Link
              href="/restaurants"
              className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-cream/70 transition-colors hover:text-brand-gold"
            >
              ← Все рестораны
            </Link>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl sm:text-4xl">
                  {restaurant?.name ?? "Схема зала"}
                </h1>
                {restaurant?.city && (
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-cream/70">
                    <MapPin className="h-4 w-4" />
                    {restaurant.city}
                    {restaurant.district ? ` · ${restaurant.district}` : ""}
                  </p>
                )}
              </div>
              {date && (
                <p className="rounded-full bg-cream/10 px-4 py-2 text-sm">
                  {date} · {time} · {partySize} гост.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Map + booking panel */}
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="lg:grid lg:grid-cols-[1fr_400px] lg:gap-6">
            <div className="flex min-h-[420px] flex-col gap-4 pb-[560px] lg:pb-0">
              {layoutLoading || !layout ? (
                <div className="grid flex-1 place-items-center rounded-2xl border border-border/70 bg-card animate-pulse">
                  <p className="text-sm text-muted-foreground">Загружаем схему зала...</p>
                </div>
              ) : (
                <div className="h-[55vh] min-h-[420px] lg:h-[70vh]">
                  <FloorPlanViewer
                    tables={layout.tables ?? []}
                    presentationOf={presentationOf}
                    onSelectTable={onSelectTable}
                    selectedTableId={selectedTableId}
                  />
                </div>
              )}
              <Legend />
            </div>

            <div className="fixed inset-x-0 bottom-0 z-50 max-h-[82vh] lg:static lg:inset-auto lg:z-auto lg:h-[70vh] lg:max-h-none">
              <BookingPanel
                restaurantId={restaurantId}
                restaurantName={restaurant?.name}
                availabilityLoaded={availabilityLoaded}
                onRefreshAvailability={() => void refetchAvailability()}
              />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
