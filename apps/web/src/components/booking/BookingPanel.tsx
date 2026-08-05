"use client";

import { useState } from "react";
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

  const stepIndex = STEP_ORDER.indexOf(step);
  const busy = createHold.isPending || confirmBooking.isPending;
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border/70 bg-card shadow-soft">
      {/* Header */}
      <div className="border-b border-border/60 p-5">
        <p className="font-serif text-lg font-semibold leading-tight">
          {restaurantName ?? "Бронирование столика"}
        </p>
        <ol className="mt-4 flex items-center gap-1.5">
          {STEP_ORDER.map((s, i) => {
            const done = i < stepIndex;
            const active = i === stepIndex;
            return (
              <li key={s} className="flex flex-1 items-center">
                <span
                  className={cn(
                    "h-1.5 w-full rounded-full transition-colors",
                    active ? "bg-brand-terracotta" : done ? "bg-brand-gold" : "bg-muted"
                  )}
                />
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-xs font-medium text-muted-foreground">
          Шаг {stepIndex + 1} из {STEP_ORDER.length} · {STEP_LABELS[step]}
        </p>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        {conflict && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
            <p className="mb-3 font-medium text-destructive">{conflict}</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={pickAnother}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-terracotta px-3 py-2 text-xs font-semibold text-cream transition-colors hover:bg-brand-terracotta-dark"
              >
                <Armchair className="h-4 w-4" /> Выбрать другой стол
              </button>
              <button
                onClick={changeSlot}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary"
              >
                <Clock className="h-4 w-4" /> Другое время
              </button>
            </div>
          </div>
        )}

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
                    Стол <strong>{selectedTableId.slice(0, 8)}</strong> выбран ·{" "}
                    {partySize} гостей · {date} в {time}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border p-3 text-center text-sm text-muted-foreground">
                    Стол ещё не выбран
                  </div>
                )}
                <button
                  disabled={!selectedTableId}
                  onClick={() => setStep("details")}
                  className="w-full rounded-xl bg-brand-terracotta py-3 text-sm font-semibold text-cream shadow-soft transition-colors hover:bg-brand-terracotta-dark disabled:opacity-50"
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
              <h3 className="font-serif text-xl font-semibold">Столик удержан!</h3>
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
              className="w-full rounded-xl bg-brand-terracotta py-3 text-sm font-semibold text-cream shadow-soft transition-colors hover:bg-brand-terracotta-dark disabled:opacity-50"
            >
              {confirmBooking.isPending ? "Подтверждаем..." : "Подтвердить бронь"}
            </button>
            <button
              onClick={changeSlot}
              className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <RefreshCw className="h-4 w-4" /> Изменить
            </button>
          </div>
        )}

        {step === "done" && (
          <div className="space-y-4 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-600/15 text-green-700">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-semibold">Бронь подтверждена!</h3>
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
      </div>
    </div>
  );
}

