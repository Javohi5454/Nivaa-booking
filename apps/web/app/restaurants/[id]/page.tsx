"use client";

import { useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, MapPin, Wallet, Armchair } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import type { Restaurant } from "@/lib/api/types";
import { useFloorLayout } from "@/src/hooks/use-floor-layout";
import { useAvailability } from "@/src/hooks/use-availability";
import { useBookingStore } from "@/src/lib/booking-store";
import { defaultDate, defaultTime } from "@/src/lib/slots";
import { getBookingTimezone } from "@/src/lib/booking-time";
import { Header } from "@/src/components/site/Header";
import { Footer } from "@/src/components/site/Footer";
import { FloorPlanViewer } from "@/src/components/floor-plan/FloorPlanViewer";
import { BookingPanel } from "@/src/components/booking/BookingPanel";
import { segmentOf, formatCheck } from "@/src/components/restaurants/RestaurantCard";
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
    duration,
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
    timezone: getBookingTimezone(),
    durationMinutes: duration,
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

  // A changed slot invalidates the previously chosen table: the availability
  // window moves, so a selection that was valid a second ago may be taken now.
  useEffect(() => {
    selectTable(null);
  }, [date, time, partySize, selectTable]);

  const availabilityLoaded = Boolean(availability);
  const availableIds = availability?.tableIds ?? [];

  const selectedTableLabel = useMemo(() => {
    if (!layout || !selectedTableId) return null;
    return layout.tables?.find((t) => t.id === selectedTableId)?.label ?? null;
  }, [layout, selectedTableId]);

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

  const segment = segmentOf(restaurant?.averageCheck, restaurant?.priceSegment);
  const check = formatCheck(restaurant?.averageCheck);
  const heroCuisines = restaurant?.cuisines ?? [];
  const hasHeroMeta = Boolean(
    restaurant && (heroCuisines.length > 0 || check || segment)
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        {/* Photo hero */}
        <section className="relative overflow-hidden bg-espresso text-cream">
          {restaurant?.photo ? (
            <>
              <img
                src={restaurant.photo}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/85 to-espresso/45" />
            </>
          ) : (
            <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-terracotta/25 blur-3xl" />
          )}

          <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
            <Link
              href="/restaurants"
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-cream/75 transition-colors hover:text-brand-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Все рестораны
            </Link>
            <div className="max-w-3xl">
              <h1 className="font-serif text-[25px] font-semibold leading-[1.15] sm:text-[39px] sm:leading-[1.1]">
                {restaurant?.name ?? "Схема зала"}
              </h1>
              {restaurant?.city && (
                <p className="mt-3 flex items-center gap-1.5 text-sm text-cream/85">
                  <MapPin className="h-4 w-4" />
                  {restaurant.city}
                  {restaurant.district ? ` · ${restaurant.district}` : ""}
                </p>
              )}
              {hasHeroMeta && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {heroCuisines.slice(0, 4).map((c) => (
                      <span
                        key={c}
                        className="rounded-full border border-cream/20 bg-cream/10 px-3 py-1 text-xs font-medium text-cream/90"
                      >
                        {c}
                      </span>
                    ))}
                    {(check || segment) && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-gold/20 px-3 py-1 text-xs font-semibold text-brand-gold">
                        <Wallet className="h-3.5 w-3.5" />
                        {[segment, check].filter(Boolean).join(" · ") || "—"}
                      </span>
                    )}
                  </div>
                )}
            </div>
            {date && (
              <p className="mt-5 inline-flex rounded-full bg-cream/10 px-4 py-2 text-sm text-cream/90">
                {date} · {time} · {partySize} гост.
              </p>
            )}
          </div>
        </section>

        {/* Map + booking panel */}
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="lg:grid lg:grid-cols-[1fr_400px] lg:gap-6">
            <div className="flex min-h-[420px] flex-col gap-4 pb-[560px] lg:pb-0">
              {layoutLoading || !layout ? (
                <div className="grid flex-1 place-items-center rounded-2xl border border-border/70 bg-card">
                  <div className="flex flex-col items-center gap-3 text-center">
                    <Armchair className="h-8 w-8 animate-pulse text-muted-foreground" />
                    <p className="text-sm animate-pulse text-muted-foreground">
                      Загружаем схему зала...
                    </p>
                  </div>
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
                selectedTableLabel={selectedTableLabel}
                availableTableIds={availableIds}
              />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}