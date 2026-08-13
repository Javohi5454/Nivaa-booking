"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowLeft, UtensilsCrossed } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import type { Cuisine, Restaurant } from "@/lib/api/types";
import { Header } from "@/src/components/site/Header";
import { Footer } from "@/src/components/site/Footer";
import { RestaurantCard } from "@/src/components/restaurants/RestaurantCard";
import { cn } from "@/lib/utils";

const heroItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function CuisinePage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const reduce = useReducedMotion();

  const { data: cuisines } = useQuery({
    queryKey: ["cuisines"],
    queryFn: () => apiFetch<Cuisine[]>("/cuisines"),
    staleTime: 60_000,
  });
  const cuisine = cuisines?.find((c) => c.slug === slug);

  const { data: restaurants, isLoading } = useQuery({
    queryKey: ["restaurants", "cuisine", slug],
    queryFn: () =>
      apiFetch<Restaurant[]>("/restaurants", { params: { cuisine: slug } }),
    enabled: Boolean(slug),
    staleTime: 60_000,
  });

  const chipCls = (active: boolean) =>
    cn(
      "inline-flex h-10 items-center rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      active
        ? "bg-brand-copper text-brand-shell shadow-soft"
        : "border border-border bg-card text-foreground hover:border-brand-copper/60 hover:text-brand-copper"
    );

  const allCuisines = cuisines ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-brand-ink text-brand-shell">
          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-copper/25 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-brand-violet/15 blur-3xl" />
          <motion.div
            initial={reduce ? false : "hidden"}
            animate="show"
            variants={{
              show: { transition: { staggerChildren: reduce ? 0 : 0.06 } },
            }}
            className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
          >
            <motion.div variants={heroItem}>
              <Link
                href="/restaurants"
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-shell/75 transition-colors hover:text-brand-violet focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Все рестораны
              </Link>
            </motion.div>
            <motion.div variants={heroItem} className="max-w-2xl">
              <h1 className="font-serif text-[25px] font-semibold leading-[1.15] sm:text-[39px] sm:leading-[1.1]">
                {cuisine?.name ?? "Кухня"}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-brand-shell/75 sm:text-base">
                {cuisine?.name
                  ? `Рестораны ${cuisine.name.toLowerCase()} кухни — выбирайте стол на схеме зала и бронируйте без звонков.`
                  : "Показываем рестораны выбранной кухни."}
              </p>
            </motion.div>
          </motion.div>
        </section>

        {/* Other cuisines */}
        {allCuisines.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/restaurants" className={chipCls(false)}>
                Все
              </Link>
              {allCuisines.map((c) => (
                <Link
                  key={c.slug}
                  href={`/cuisines/${c.slug}`}
                  className={chipCls(c.slug === slug)}
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Restaurant grid */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
          {isLoading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-border/60 bg-card animate-pulse"
                >
                  <div className="aspect-[4/3] bg-border/50" />
                  <div className="space-y-3 p-5">
                    <div className="h-6 w-3/4 rounded-full bg-border/60" />
                    <div className="h-4 w-1/2 rounded-full bg-border/50" />
                  </div>
                </div>
              ))}
            </div>
          ) : restaurants && restaurants.length === 0 ? (
            <div className="grid place-items-center rounded-2xl border border-dashed border-border py-24 text-center">
              <div>
                <UtensilsCrossed className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                <p className="font-serif text-[20px] font-semibold text-brand-ink">
                  Скоро появятся заведения этой кухни
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  А пока посмотрите все рестораны города
                </p>
                <Link
                  href="/restaurants"
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-brand-copper px-5 text-sm font-semibold text-brand-shell transition-colors hover:bg-brand-copper-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Все рестораны
                </Link>
              </div>
            </div>
          ) : (
            <motion.div
              className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
              initial={reduce ? false : "hidden"}
              animate="show"
              variants={{
                show: { transition: { staggerChildren: reduce ? 0 : 0.05 } },
              }}
            >
              {(restaurants ?? []).map((restaurant) => (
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