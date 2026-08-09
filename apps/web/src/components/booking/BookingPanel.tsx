"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Clock, RefreshCw, Armchair, CalendarCheck2 } from "lucide-react";
import { useBookingStore } from "@/src/lib/booking-store";
import { getBookingTimezone, toLocalStartsAt } from "@/src/lib/booking-time";
import { useCreateHold, useConfirmBooking, isConflictError } from "@/src/hooks/use-booking";
import { DURATION_OPTIONS } from "@/src/lib/slots";
import { SlotPicker } from "./SlotPicker";
import { GuestForm, type GuestDetails } from "./GuestForm";
import type { Booking, BookingHold } from "@/lib/api/types";
import { cn } from "@/lib/utils";

interface BookingPanelProps {
  restaurantId: string;
  restaurantName?: string;
  availabilityLoaded: boolean;
  onRefreshAvailability: () => void;
  selectedTableLabel?: string | null;
  availableTableIds: string[];
}

const STEP_ORDER = ["slot", "table", "details", "hold", "done"] as const;
const STEP_LABELS: Record<(typeof STEP_ORDER)[number], string> = {
  slot: "Дата и время",
  table: "Выберите стол",
  details: "Ваши данные",
  hold: "Бронь удерживается",
  done: "Готово",
};

export function BookingPanel({
  restaurantId,
  restaurantName,
  availabilityLoaded,
  onRefreshAvailability,
  selectedTableLabel,
  availableTableIds,
}: BookingPanelProps) {
  const {
    date,
    time,
    partySize,
    duration,
    selectedTableId,
    step,
    setDate,
    setTime,
    setPartySize,
    setDuration,
    selectTable,
    setStep,
  } = useBookingStore();

  const [hold, setHold] = useState<BookingHold | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  const createHold = useCreateHold();
  const confirmBooking = useConfirmBooking();
  const reduceMotion = useReducedMotion();

  // Live countdown for the hold-expiry window (ticked only while on the hold step).
  useEffect(() => {
    if (step !== "hold") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [step, hold?.id, hold?.expiresAt]);

  const durationLabel =
    DURATION_OPTIONS.find((o) => o.value === duration)?.label ??
    `${duration} мин`;

  // Direction of the step transition: forward = slide in from the right,
  // backward = slide in from the left (movement matches the user's intent).
  const stepIndex = STEP_ORDER.indexOf(step);
  const prevIndexRef = useRef(stepIndex);
  const directionRef = useRef<1 | -1>(1);
  useEffect(() => {
    if (stepIndex !== prevIndexRef.current) {
      directionRef.current = stepIndex > prevIndexRef.current ? 1 : -1;
      prevIndexRef.current = stepIndex;
    }
  }, [stepIndex]);

  const pickAnother = () => {
    setConflict(null);
    selectTable(null);
    setStep("table");
    onRefreshAvailability();
  };

  const changeSlot = () => {
    setConflict(null);
    selectTable(null);
    setStep("slot");
  };

  const submitGuest = async (details: GuestDetails) => {
    setConflict(null);
    if (!selectedTableId) {
      setStep("table");
      return;
    }
    const startsAt = toLocalStartsAt(date, time);
    try {
      const result = await createHold.mutateAsync({
        restaurantId,
        partySize,
        startsAt,
        timezone: getBookingTimezone(),
        durationMinutes: duration,
        tableId: selectedTableId,
        comment: details.comment || undefined,
        firstName: details.firstName,
        lastName: details.lastName || undefined,
        phone: details.phone,
      });
      setHold(result);
      setStep("hold");
    } catch (err) {
      if (isConflictError(err)) {
        setConflict(
          "К сожалению, этот стол только что заняли на выбранное время. Выберите другой стол или время."
        );
      } else {
        setConflict(err instanceof Error ? err.message : "Не удалось забронировать");
      }
    }
  };

  const confirmHold = async () => {
    if (!hold?.id) return;
    setConflict(null);
    try {
      const result = await confirmBooking.mutateAsync(hold.id);
      setBooking(result);
      setStep("done");
    } catch (err) {
      if (isConflictError(err)) {
        setConflict(
          "Стол был занят кем-то другим во время оформления. Выберите другой стол или время."
        );
        pickAnother();
      } else {
        setConflict(err instanceof Error ? err.message : "Не удалось подтвердить");
      }
    }
  };

  const busy = createHold.isPending || confirmBooking.isPending;
  const isDone = step === "done";

  // Slide+fade variants that respect the step direction and reduced-motion.
  const stepVariants = {
    enter: (dir: 1 | -1) => ({ x: dir * (reduceMotion ? 0 : 60), opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: 1 | -1) => ({ x: dir * (reduceMotion ? 0 : -60), opacity: 0 }),
  };

  return (
    <div
      className={cn(
        "flex h-full flex-col border border-border/70 bg-card shadow-soft",
        "rounded-t-2xl lg:rounded-2xl",
        "max-lg:max-h-[82vh]"
      )}
    >
      {/* Header */}
      <div className="border-b border-border/60 bg-card p-5">
        <p className="font-serif text-[20px] font-semibold leading-[1.2]">
          {restaurantName ?? "Бронирование столика"}
        </p>
        <ol className="mt-4 flex items-center gap-1.5">
          {STEP_ORDER.map((s, i) => {
            const done = i < stepIndex;
            const active = i === stepIndex && !isDone;
            return (
              <li key={s} className="flex flex-1 items-center">
                <span
                  className={cn(
                    "h-1.5 w-full rounded-full transition-colors duration-300",
                    active || isDone ? "bg-brand-terracotta" : done ? "bg-brand-gold" : "bg-muted"
                  )}
                />
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-xs font-medium text-muted-foreground">
          Шаг {Math.min(stepIndex + 1, STEP_ORDER.length)} из {STEP_ORDER.length} ·{" "}
          {STEP_LABELS[step]}
        </p>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        {conflict && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={
              reduceMotion ? { opacity: 1 } : { opacity: 1, x: [0, -4, 4, -4, 4, 0] }
            }
            transition={{ duration: reduceMotion ? 0.15 : 0.3 }}
            className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm"
            role="alert"
          >
            <p className="mb-3 font-medium text-destructive">{conflict}</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={pickAnother}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-terracotta px-3 py-2 text-xs font-semibold text-cream transition-colors hover:bg-brand-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Armchair className="h-4 w-4" /> Выбрать другой стол
              </button>
              <button
                onClick={changeSlot}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Clock className="h-4 w-4" /> Другое время
              </button>
            </div>
          </motion.div>
        )}

        <AnimatePresence mode="wait" custom={directionRef.current} initial={false}>
          <motion.div
            key={step}
            custom={directionRef.current}
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === "slot" && (
              <SlotPicker
                value={{ date, time, partySize, duration }}
                onChange={(u) => {
                  setDate(u.date ?? date);
                  setTime(u.time ?? time);
                  setPartySize(u.partySize ?? partySize);
                  setDuration(u.duration ?? duration);
                }}
                onContinue={() => setStep("table")}
              />
            )}

            {step === "table" && (
              <div className="space-y-4">
                {!availabilityLoaded ? (
                  <div className="flex flex-col items-center gap-2 py-6 text-center text-muted-foreground">
                    <Clock className="h-6 w-6 animate-pulse" />
                    <p className="text-sm">Проверяем доступность столов...</p>
                  </div>
                ) : availableTableIds.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <Armchair className="h-8 w-8 text-muted-foreground" />
                    <div>
                      <p className="font-serif text-[20px] font-semibold text-espresso">
                        Свободных столов нет
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        На {date} в {time} на {partySize} гостей зал занят.
                        Попробуйте другое время.
                      </p>
                    </div>
                    <button
                      onClick={changeSlot}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-terracotta px-5 text-sm font-semibold text-cream transition-colors hover:bg-brand-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Clock className="h-4 w-4" /> Выбрать другое время
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Свободно столов:{" "}
                      <strong className="text-foreground">
                        {availableTableIds.length}
                      </strong>
                      . Нажмите на свободный стол на карте, чтобы выбрать его.
                    </p>
                    {selectedTableId ? (
                      <div className="flex items-start justify-between gap-3 rounded-xl border border-brand-gold/50 bg-brand-gold/10 p-3 text-sm">
                        <div>
                          <p className="font-semibold text-espresso">
                            {selectedTableLabel ?? "Стол выбран"}
                          </p>
                          <p className="mt-0.5 text-muted-foreground">
                            {date} в {time} · {partySize} гостей · {durationLabel}
                          </p>
                        </div>
                        <Armchair className="h-5 w-5 shrink-0 text-brand-terracotta" />
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-border p-3 text-center text-sm text-muted-foreground">
                        Стол ещё не выбран — нажмите на карте выше
                      </div>
                    )}
                    <button
                      disabled={!selectedTableId}
                      onClick={() => setStep("details")}
                      className="w-full rounded-xl bg-brand-terracotta py-3 text-sm font-semibold text-cream shadow-soft transition-colors hover:bg-brand-terracotta-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Продолжить
                    </button>
                  </>
                )}
              </div>
            )}

            {step === "details" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/60 px-3 py-2.5 text-xs text-muted-foreground">
                  <span>
                    {date} в {time} · {partySize} гост.
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Armchair className="h-3.5 w-3.5 text-brand-terracotta" />
                    {selectedTableLabel ?? "Стол"} · {durationLabel}
                  </span>
                </div>
                <GuestForm
                  submitting={busy}
                  onSubmit={(d) => void submitGuest(d)}
                  onBack={() => (selectedTableId ? setStep("table") : setStep("slot"))}
                />
              </div>
            )}

            {step === "hold" && hold && (
              <div className="space-y-4 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-gold/20 text-brand-gold">
                  <Clock className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-serif text-[25px] font-semibold leading-[1.15]">
                    Столик удержан!
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selectedTableLabel ?? "Стол"} · {date} в {time} · {partySize}{" "}
                    гостей · {durationLabel}
                  </p>
                  {hold.expiresAt && (() => {
                    const msLeft = new Date(hold.expiresAt!).getTime() - now;
                    const expired = msLeft <= 0;
                    const minutes = Math.max(0, Math.floor(msLeft / 60_000));
                    const seconds = Math.max(
                      0,
                      Math.floor((msLeft % 60_000) / 1000)
                    );
                    return (
                      <p
                        className={cn(
                          "mt-2 text-xs tabular-nums",
                          expired ? "text-destructive" : "text-muted-foreground"
                        )}
                      >
                        {expired
                          ? "Время удержания истекло — попробуйте заново"
                          : `Удерживается ещё ${String(minutes).padStart(2, "0")}:${String(
                              seconds
                            ).padStart(2, "0")}`}
                      </p>
                    );
                  })()}
                </div>
                <button
                  disabled={busy}
                  onClick={() => void confirmHold()}
                  className="w-full rounded-xl bg-brand-terracotta py-3 text-sm font-semibold text-cream shadow-soft transition-colors hover:bg-brand-terracotta-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {confirmBooking.isPending ? "Подтверждаем..." : "Подтвердить бронь"}
                </button>
                <button
                  onClick={changeSlot}
                  className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RefreshCw className="h-4 w-4" /> Изменить
                </button>
              </div>
            )}

            {step === "done" && (
              <div className="space-y-4 text-center">
                <motion.div
                  initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={
                    reduceMotion ? { duration: 0.1 } : { type: "spring", stiffness: 260, damping: 18 }
                  }
                  className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-gold/20 text-brand-gold"
                >
                  <CheckCircle2 className="h-8 w-8" />
                </motion.div>
                <div>
                  <motion.h3
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: reduceMotion ? 0 : 0.15, duration: 0.25 }}
                    className="font-serif text-[25px] font-semibold leading-[1.15]"
                  >
                    Бронь подтверждена!
                  </motion.h3>
                  {booking?.bookingNumber && (
                    <p className="mt-2 text-sm">
                      Номер брони: <strong>{booking.bookingNumber}</strong>
                    </p>
                  )}
                  <p className="mt-1 text-sm text-muted-foreground">
                    {restaurantName ?? "Ресторан"} · {selectedTableLabel ?? "Стол"} ·{" "}
                    {date} в {time} · {partySize} гост., {durationLabel}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    Копия брони и кнопка отмены — на странице «Мои брони».
                  </p>
                </div>
                <Link
                  href="/bookings"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-terracotta py-3 text-sm font-semibold text-cream shadow-soft transition-colors hover:bg-brand-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CalendarCheck2 className="h-4 w-4" /> Мои брони
                </Link>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
