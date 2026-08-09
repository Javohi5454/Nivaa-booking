"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin, Users, SearchX, RotateCcw } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import type { Cuisine, Restaurant } from "@/lib/api/types";
import { Header } from "@/src/components/site/Header";
import { Footer } from "@/src/components/site/Footer";
import { RestaurantCard } from "@/src/components/restaurants/RestaurantCard";
import { cn } from "@/lib/utils";

const inputCls =
  "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

export default function RestaurantsPage() {
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [partySize, setPartySize] = useState("");
  const reduce = useReducedMotion();

  const party = partySize ? Number(partySize) : undefined;

  const { data: cuisines } = useQuery({
    queryKey: ["cuisines"],
    queryFn: () => apiFetch<Cuisine[]>("/cuisines"),
    staleTime: 60_000,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["restaurants", city, district, cuisine, party],
    queryFn: () =>
      apiFetch<Restaurant[]>("/restaurants", {
        params: { city, district, cuisine, partySize: party },
      }),
    staleTime: 60_000,
  });

  const hasFilters = Boolean(city || district || cuisine || party);
  const clearFilters = () => {
    setCity("");
    setDistrict("");
    setCuisine("");
    setPartySize("");
  };

  const chipCls = (active: boolean) =>
    cn(
      "h-10 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      active
        ? "bg-brand-terracotta text-cream shadow-soft"
        : "border border-border bg-background text-foreground hover:border-brand-terracotta/60 hover:text-brand-terracotta"
    );

  // Re-mount the grid on every filter change so the list re-staggers without layout jumps.
  const gridKey = `r:${city}|${district}|${cuisine}|${party ?? ""}`;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="font-serif text-[39px] font-semibold leading-[1.1] text-espresso">
          Рестораны
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Найдём идеальное место для вашего вечера
        </p>

        {/* Filters */}
        <div className="mt-8 rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Кухня
            </span>
            {!cuisines
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-10 w-24 animate-pulse rounded-full bg-border/60"
                  />
                ))
              : (
                  <>
                    <button
                      type="button"
                      onClick={() => setCuisine("")}
                      className={chipCls(cuisine === "")}
                    >
                      Все
                    </button>
                    {cuisines.map((c) => (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => setCuisine(c.slug)}
                        className={chipCls(cuisine === c.slug)}
                      >
                        {c.name}
                      </button>
                    ))}
                  </>
                )}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Город"
                className={`${inputCls} pl-9`}
              />
            </div>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Район"
                className={`${inputCls} pl-9`}
              />
            </div>
            <div className="relative">
              <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <select
                value={partySize}
                onChange={(e) => setPartySize(e.target.value)}
                className={`${inputCls} appearance-none pl-9`}
              >
                <option value="">Гостей</option>
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="mt-8">
          {isLoading && (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-border/60 bg-card animate-pulse"
                >
                  <div className="aspect-[4/3] bg-border/50" />
                  <div className="space-y-3 p-5">
                    <div className="h-6 w-3/4 rounded-full bg-border/60" />
                    <div className="h-4 w-1/2 rounded-full bg-border/50" />
                    <div className="h-9 w-full rounded-xl bg-border/50" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && isError && (
            <div className="grid place-items-center rounded-2xl border border-dashed border-border py-24 text-center">
              <div>
                <RotateCcw className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Не удалось загрузить рестораны
                </p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-brand-terracotta px-5 text-sm font-semibold text-cream transition-colors hover:bg-brand-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RotateCcw className="h-4 w-4" /> Попробовать снова
                </button>
              </div>
            </div>
          )}

          {!isLoading && !isError && data && (
            <>
              {data.length === 0 ? (
                <div className="grid place-items-center rounded-2xl border border-dashed border-border py-24 text-center">
                  <div>
                    <SearchX className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                    <p className="font-serif text-[20px] font-semibold text-espresso">
                      Ничего не найдено
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Попробуйте изменить фильтры или посмотреть все заведения
                    </p>
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-espresso transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <RotateCcw className="h-4 w-4" /> Сбросить фильтры
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <motion.div
                  key={gridKey}
                  className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
                  initial={reduce ? false : "hidden"}
                  animate="show"
                  variants={{
                    show: { transition: { staggerChildren: reduce ? 0 : 0.05 } },
                  }}
                >
                  {data.map((restaurant) => (
                    <RestaurantCard key={restaurant.id} restaurant={restaurant} />
                  ))}
                </motion.div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}