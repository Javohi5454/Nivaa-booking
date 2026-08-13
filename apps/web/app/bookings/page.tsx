"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { CalendarCheck2, Phone, Search, Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import type { GuestBooking, GuestBookingsResponse } from "@/lib/api/types";
import { Header } from "@/src/components/site/Header";
import { Footer } from "@/src/components/site/Footer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";

const STATUS_META: Record<string, { label: string; cls: string }> = {
  CONFIRMED: {
    label: "Подтверждена",
    cls: "border-brand-violet/50 bg-brand-violet/15 text-brand-violet",
  },
  SEATED: {
    label: "За столом",
    cls: "border-brand-copper/40 bg-brand-copper/10 text-brand-copper",
  },
  CANCELLED: {
    label: "Отменена",
    cls: "border-border bg-muted text-muted-foreground",
  },
  COMPLETED: {
    label: "Завершена",
    cls: "border-border bg-secondary text-muted-foreground",
  },
};

function statusMeta(status: string): { label: string; cls: string } {
  return (
    STATUS_META[status] ?? {
      label: status,
      cls: "border-border bg-muted text-muted-foreground",
    }
  );
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const isCancellable = (status: string) => status === "CONFIRMED";

// Card entry / exit animation, reused by both section lists. The parent grid
// staggers these; the container is keyed so it re-runs on every render.
const cardItemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    x: -16,
    transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function BookingsPage() {
  const reduce = useReducedMotion();
  const [phone, setPhone] = useState("");
  const [queryPhone, setQueryPhone] = useState("");
  const [cancelTarget, setCancelTarget] = useState<GuestBooking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const searched = queryPhone.length > 0;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["bookings", queryPhone],
    queryFn: () =>
      apiFetch<GuestBookingsResponse>("/bookings", {
        params: { phone: queryPhone },
      }),
    enabled: searched,
    staleTime: 30_000,
  });

  const upcoming = data?.upcoming ?? [];
  const past = data?.past ?? [];
  const hasAny = upcoming.length > 0 || past.length > 0;

  const submit = () => {
    const normalized = phone.trim();
    if (!normalized) return;
    setQueryPhone(normalized);
  };

  const doCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError("");
    try {
      await apiFetch<void>(`/bookings/${cancelTarget.id}/cancel`, {
        method: "POST",
        body: JSON.stringify({
          phone: queryPhone,
          cancelToken: cancelTarget.cancelToken,
        }),
      });
      setCancelTarget(null);
      await refetch();
    } catch (e) {
      setCancelError(
        e instanceof ApiError ? e.message : "Не удалось отменить бронь"
      );
    } finally {
      setCancelling(false);
    }
  };

  const renderCard = (booking: GuestBooking) => {
    const meta = statusMeta(booking.status);
    return (
      <motion.article
        key={booking.id}
        layout
        variants={cardItemVariants}
        initial={reduce ? false : "hidden"}
        exit={reduce ? "hidden" : "exit"}
        className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-serif text-[20px] font-semibold leading-[1.2] text-brand-ink">
              {booking.restaurant.name}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatDateTime(booking.startsAt)} · {booking.partySize} гост.
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {booking.table?.label
                ? `Стол: ${booking.table.label} · `
                : ""}
              Номер {booking.bookingNumber}
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold ${meta.cls}`}
          >
            {meta.label}
          </span>
        </div>

        {isCancellable(booking.status) && (
          <button
            type="button"
            onClick={() => {
              setCancelError("");
              setCancelTarget(booking);
            }}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Trash2 className="h-3.5 w-3.5" /> Отменить бронь
          </button>
        )}
      </motion.article>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="font-serif text-[39px] font-semibold leading-[1.1] text-brand-ink">
          Мои брони
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Введите номер телефона — покажем все брони и позволим отменить любую
          из них без звонков.
        </p>

        {/* Phone entry */}
        <div className="mt-8 rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submit();
                }}
                placeholder="+998901234567"
                className="h-11 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <button
              type="button"
              onClick={submit}
              disabled={!phone.trim()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-copper px-6 text-sm font-semibold text-brand-shell shadow-soft transition-colors hover:bg-brand-copper-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Search className="h-4 w-4" /> Показать
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="mt-8">
          {!searched && (
            <div className="grid place-items-center rounded-2xl border border-dashed border-border py-16 text-center">
              <div>
                <CalendarCheck2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Введите номер, чтобы увидеть брони
                </p>
              </div>
            </div>
          )}

          {searched && isLoading && (
            <div className="space-y-4">
              {Array.from({ length: 2 }).map((_, i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-2xl border border-border/60 bg-card"
                />
              ))}
            </div>
          )}

          {searched && isError && (
            <div className="grid place-items-center rounded-2xl border border-dashed border-border py-16 text-center">
              <div>
                <p className="text-sm text-muted-foreground">
                  Не удалось найти брони. Попробуйте ещё раз.
                </p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="mt-4 inline-flex h-10 items-center rounded-xl bg-brand-copper px-5 text-sm font-semibold text-brand-shell transition-colors hover:bg-brand-copper-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Повторить
                </button>
              </div>
            </div>
          )}

          {searched && !isLoading && !isError && data && hasAny && (
            <div className="space-y-8">
              {upcoming.length > 0 && (
                <section>
                  <h2 className="font-serif text-[20px] font-semibold leading-[1.2] text-brand-ink">
                    Предстоящие
                  </h2>
                  <motion.div
                    key="upcoming-list"
                    className="mt-4 space-y-4"
                    initial={reduce ? false : "hidden"}
                    animate="show"
                    variants={{
                      show: { transition: { staggerChildren: reduce ? 0 : 0.05 } },
                    }}
                  >
                    {upcoming.map(renderCard)}
                  </motion.div>
                </section>
              )}
              {past.length > 0 && (
                <section>
                  <h2 className="font-serif text-[20px] font-semibold leading-[1.2] text-brand-ink">
                    Прошедшие
                  </h2>
                  <motion.div
                    key="past-list"
                    className="mt-4 space-y-4"
                    initial={reduce ? false : "hidden"}
                    animate="show"
                    variants={{
                      show: { transition: { staggerChildren: reduce ? 0 : 0.05 } },
                    }}
                  >
                    {past.map(renderCard)}
                  </motion.div>
                </section>
              )}
            </div>
          )}

          {searched && !isLoading && !isError && data && !hasAny && (
            <div className="grid place-items-center rounded-2xl border border-dashed border-border py-20 text-center">
              <div>
                <CalendarCheck2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                <p className="font-serif text-[20px] font-semibold text-brand-ink">
                  {data.message ?? "Броней на этот номер не найдено"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Забронируйте стол — и он появится здесь
                </p>
                <Link
                  href="/restaurants"
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-brand-copper px-5 text-sm font-semibold text-brand-shell transition-colors hover:bg-brand-copper-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Выбрать ресторан
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />

      {/* Cancel confirmation */}
      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-[20px] text-brand-ink">
              Отменить бронь?
            </DialogTitle>
            <DialogDescription>
              {cancelTarget
                ? `Бронь ${cancelTarget.restaurant.name} на ${formatDateTime(
                    cancelTarget.startsAt
                  )} будет отменена. Это действие нельзя отменить.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {cancelError && (
            <p
              className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
              role="alert"
            >
              {cancelError}
            </p>
          )}
          <DialogFooter>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
              className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Оставить
            </button>
            <button
              type="button"
              onClick={() => void doCancel()}
              disabled={cancelling}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-destructive px-4 text-sm font-semibold text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Trash2 className="h-4 w-4" />
              {cancelling ? "Отменяем..." : "Отменить бронь"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}