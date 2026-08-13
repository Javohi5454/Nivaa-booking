"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import type { Cuisine, Restaurant } from "@/lib/api/types";
import { Header } from "@/src/components/site/Header";
import { Footer } from "@/src/components/site/Footer";
import { RestaurantCard, CARD_EASE } from "@/src/components/restaurants/RestaurantCard";

const heroItem: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: CARD_EASE },
  },
};

const chipCls =
  "inline-flex h-10 items-center rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-brand-copper/60 hover:text-brand-copper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function Home() {
  const reduce = useReducedMotion();

  const { data: cuisines } = useQuery({
    queryKey: ["cuisines"],
    queryFn: () => apiFetch<Cuisine[]>("/cuisines"),
    staleTime: 60_000,
  });

  const { data: restaurants } = useQuery({
    queryKey: ["restaurants", "featured"],
    queryFn: () => apiFetch<Restaurant[]>("/restaurants"),
    staleTime: 60_000,
  });

  const featured = (restaurants ?? []).slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-brand-ink text-brand-shell">
          <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-brand-copper/25 blur-3xl" />
          <div className="pointer-events-none absolute -left-32 bottom-0 h-[380px] w-[380px] rounded-full bg-brand-violet/15 blur-3xl" />
          <motion.div
            initial={reduce ? false : "hidden"}
            animate="show"
            variants={{
              show: { transition: { staggerChildren: reduce ? 0 : 0.06 } },
            }}
            className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32"
          >
            <motion.p
              variants={heroItem}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-shell/15 bg-brand-shell/5 px-4 py-1.5 text-xs font-medium tracking-wide text-brand-violet"
            >
              <Sparkles className="h-3.5 w-3.5" /> Премиальные рестораны города
            </motion.p>
            <motion.h1
              variants={heroItem}
              className="max-w-3xl font-serif text-[39px] leading-[1.1] sm:text-[49px] sm:leading-[1.05]"
            >
              Ваш идеальный стол <br />
              <span className="text-brand-violet">уже ждёт</span>
            </motion.h1>
            <motion.p
              variants={heroItem}
              className="mt-6 max-w-xl text-base leading-relaxed text-brand-shell/75 sm:text-lg"
            >
              Выберите ресторан, посмотрите схему зала в реальном времени и
              забронируйте любимый столик за минуту — прямо с телефона.
            </motion.p>
            <motion.div
              variants={heroItem}
              className="mt-10 flex flex-wrap items-center gap-4"
            >
              <Link
                href="/restaurants"
                className="group inline-flex items-center gap-2 rounded-full bg-brand-copper px-7 py-3.5 text-sm font-semibold text-brand-shell shadow-soft-lg transition-colors hover:bg-brand-copper-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Найти ресторан
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/bookings"
                className="rounded-full border border-brand-shell/25 px-7 py-3.5 text-sm font-medium text-brand-shell transition-colors hover:bg-brand-shell/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Мои брони
              </Link>
            </motion.div>
          </motion.div>
        </section>

{/* Кухни города */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-[31px] font-semibold leading-[1.1] text-brand-ink">
                Кухни города
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Выберите направление — покажем подходящие заведения
              </p>
            </div>
            <Link
              href="/restaurants"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand-copper transition-colors hover:text-brand-copper-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Все рестораны
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {!cuisines ? (
            <div className="mt-6 flex flex-wrap gap-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-10 w-28 animate-pulse rounded-full bg-border/60"
                />
              ))}
            </div>
          ) : cuisines.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Скоро появятся новые кухни — загляните на{" "}
              <Link
                href="/restaurants"
                className="text-brand-copper underline underline-offset-4"
              >
                все рестораны
              </Link>
              .
            </p>
          ) : (
            <div className="mt-6 flex flex-wrap gap-2.5">
              {cuisines.map((cuisine) => (
                <Link
                  key={cuisine.slug}
                  href={`/cuisines/${cuisine.slug}`}
                  className={chipCls}
                >
                  {cuisine.name}
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Избранные заведения */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <h2 className="font-serif text-[31px] font-semibold leading-[1.1] text-brand-ink">
            Избранные заведения
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Топ-места, которые гости бронируют чаще всего
          </p>

          {!restaurants ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[4/3] animate-pulse rounded-2xl bg-border/50"
                />
              ))}
            </div>
          ) : (
            <motion.div
              className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
              initial={reduce ? false : "hidden"}
              animate="show"
              variants={{
                show: { transition: { staggerChildren: reduce ? 0 : 0.05 } },
              }}
            >
              {featured.map((restaurant) => (
                <RestaurantCard key={restaurant.id} restaurant={restaurant} />
              ))}
            </motion.div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}