"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin, Users, ArrowRight, Search } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import type { Restaurant } from "@/lib/api/types";
import { Header } from "@/src/components/site/Header";
import { Footer } from "@/src/components/site/Footer";

const inputCls =
  "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

export default function RestaurantsPage() {
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [partySize, setPartySize] = useState("");

  const party = partySize ? Number(partySize) : undefined;
  const reduce = useReducedMotion();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["restaurants", city, district, cuisine, party],
    queryFn: () =>
      apiFetch<Restaurant[]>("/restaurants", {
        params: { city, district, cuisine, partySize: party },
      }),
    staleTime: 60_000,
  });

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="font-serif text-4xl text-espresso">Рестораны</h1>
        <p className="mt-2 text-muted-foreground">
          Найдём идеальное место для вашего вечера
        </p>

        {/* Filters */}
        <div className="mt-8 grid gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-4">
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
          <input
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
            placeholder="Кухня (например, italian)"
            className={inputCls}
          />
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
        {/* Results */}
        <div className="mt-8">
          {isLoading && (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="h-44 animate-pulse rounded-2xl border border-border/60 bg-card"
                />
              ))}
            </div>
          )}

          {isError && (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
              <p className="text-destructive">Не удалось загрузить рестораны.</p>
              <button
                onClick={() => void refetch()}
                className="mt-4 rounded-full bg-brand-terracotta px-5 py-2 text-sm font-semibold text-cream"
              >
                Попробовать снова
              </button>
            </div>
          )}

          {!isLoading && !isError && data && (
            <>
              {data.length === 0 ? (
                <div className="grid place-items-center py-24 text-center">
                  <Search className="mb-3 h-8 w-8 text-muted-foreground" />
                  <p className="text-muted-foreground">Ничего не найдено</p>
                </div>
              ) : (
                <motion.div
                  className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
                  initial={reduce ? false : "hidden"}
                  animate="show"
                  variants={{ show: { transition: { staggerChildren: reduce ? 0 : 0.05 } } }}
                >
                  {data.map((r) => (
                    <motion.div
                      key={r.id}
                      variants={{
                        hidden: { opacity: 0, y: 16 },
                        show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
                      }}
                    >
                      <Link
                        href={`/restaurants/${r.id}`}
                      className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-6 shadow-soft transition-all hover:-translate-y-1 hover:border-brand-terracotta/50 hover:shadow-soft-lg"
                    >
                      <div>
                        <h2 className="font-serif text-2xl text-espresso transition-colors group-hover:text-brand-terracotta">
                          {r.name}
                        </h2>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          {[r.city, r.district].filter(Boolean).join(", ") || "—"}
                        </p>
                        {(r.cuisines ?? []).length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {(r.cuisines ?? []).slice(0, 3).map((c) => (
                              <span
                                key={c}
                                className="rounded-full bg-brand-sand px-3 py-1 text-xs font-medium text-espresso"
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="mt-5 flex items-center justify-between">
                        {r.averageCheck ? (
                          <span className="text-sm font-medium text-muted-foreground">
                            Средний чек {r.averageCheck.toLocaleString("ru-RU")} сум
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-terracotta">
                          Схема зала
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </Link>
                    </motion.div>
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

