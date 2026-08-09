"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Clock, RefreshCw, Armchair } from "lucide-react";
import { useBookingStore } from "@/src/lib/booking-store";
import { useCreateHold, useConfirmBooking, isConflictError } from "@/src/hooks/use-booking";
import { SlotPicker } from "./SlotPicker";
import { GuestForm, type GuestDetails } from "./GuestForm";
import type { Booking, BookingHold } from "@/lib/api/types";
import { cn } from "@/lib/utils";

interface BookingPanelProps {
  restaurantId: string;
  restaurantName?: string;
  availabilityLoaded: boolean;
  onRefreshAvailability: () => void;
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

  const createHold = useCreateHold();
  const confirmBooking = useConfirmBooking();
  const reduceMotion = useReducedMotion();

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
    const startsAt = `${date}T${time}:00.000Z`;
    try {
      const result = await createHold.mutateAsync({
        restaurantId,
        partySize,
        startsAt,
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
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">
                      Нажмите на свободный стол на карте, чтобы выбрать его.
                    </p>
                    {selectedTableId ? (
                      <div className="rounded-xl border border-brand-gold/50 bg-brand-gold/10 p-3 text-sm">
                        Стол выбран · {partySize} гостей · {date} в {time}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-border p-3 text-center text-sm text-muted-foreground">
                        Стол ещё не выбран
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
              <GuestForm
                submitting={busy}
                onSubmit={(d) => void submitGuest(d)}
                onBack={() => (selectedTableId ? setStep("table") : setStep("slot"))}
              />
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
                    {date} в {time} · {partySize} гостей
                  </p>
                  {hold.expiresAt && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Удерживается до{" "}
                      {new Date(hold.expiresAt).toLocaleTimeString("ru-RU", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  )}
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
                    Ждём вас {date} в {time}. Приятного вечера!
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
