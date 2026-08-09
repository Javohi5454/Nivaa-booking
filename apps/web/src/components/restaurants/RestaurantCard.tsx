"use client";

import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { MapPin, ArrowRight, Armchair } from "lucide-react";
import type { Restaurant } from "@/lib/api/types";

/** Shared card easing curve (ease-out cubic) for entry animations. */
export const CARD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function formatCheck(check?: number | null): string {
  if (!check) return "";
  return `${check.toLocaleString("ru-RU")} сум`;
}

/** Price segment `$`/`$$`/`$$$` — from API when present, else derived client-side. */
export function segmentOf(
  check?: number | null,
  segment?: string | null
): string {
  if (segment) return segment;
  if (typeof check === "number") {
    if (check < 100_000) return "$";
    if (check < 250_000) return "$$";
    return "$$$";
  }
  return "";
}

/** Framer-motion variants for staggered restaurant grids (propagated by parents). */
export const restaurantCardVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: CARD_EASE },
  },
};

interface RestaurantCardProps {
  restaurant: Restaurant;
  className?: string;
}

export function RestaurantCard({ restaurant, className }: RestaurantCardProps) {
  const check = formatCheck(restaurant.averageCheck);
  const segment = segmentOf(restaurant.averageCheck, restaurant.priceSegment);
  const cuisines = restaurant.cuisines ?? [];

  return (
    <motion.div variants={restaurantCardVariants} className={className}>
      <Link
        href={`/restaurants/${restaurant.id}`}
        className="card-lift group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft transition-all duration-200 hover:border-brand-terracotta/50 hover:shadow-soft-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-brand-sand">
          {restaurant.photo ? (
            <img
              src={restaurant.photo}
              alt={restaurant.name}
              loading="lazy"
              className="card-img-zoom h-full w-full object-cover transition-transform duration-500 ease-out"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-brand-terracotta/50">
              <Armchair className="h-12 w-12" />
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/50 via-transparent to-transparent" />
          {segment && (
            <span className="absolute right-3 top-3 rounded-full bg-cream/90 px-2.5 py-1 text-xs font-semibold text-espresso shadow-soft backdrop-blur-sm">
              {segment}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <h2 className="font-serif text-[25px] font-semibold leading-[1.15] text-espresso transition-colors group-hover:text-brand-terracotta">
            {restaurant.name}
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 shrink-0 text-brand-terracotta/70" />
            {[restaurant.city, restaurant.district]
              .filter(Boolean)
              .join(", ") || "Ташкент"}
          </p>

          {cuisines.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {cuisines.slice(0, 3).map((c) => (
                <span
                  key={c}
                  className="rounded-full bg-brand-sand px-3 py-1 text-xs font-medium text-espresso"
                >
                  {c}
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
            {check ? (
              <span className="text-sm font-medium leading-snug text-muted-foreground">
                {check}
              </span>
            ) : (
              <span />
            )}
            <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-terracotta">
              Схема зала
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}