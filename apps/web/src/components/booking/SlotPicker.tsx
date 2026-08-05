"use client";

import { useMemo } from "react";
import { CalendarDays, Users, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildSlots, defaultDate, PARTY_SIZES, DURATION_OPTIONS } from "@/src/lib/slots";

export interface SlotSelection {
  date: string;
  time: string;
  partySize: number;
  duration: number;
}

interface SlotPickerProps {
  value: SlotSelection;
  onChange: (update: Partial<SlotSelection>) => void;
  onContinue: () => void;
}

export function SlotPicker({ value, onChange, onContinue }: SlotPickerProps) {
  const slots = useMemo(() => buildSlots(value.date || defaultDate()), [value.date]);
  const canContinue = Boolean(value.date && value.time);

  return (
    <div className="space-y-6">
      {/* Date */}
      <div>
        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <CalendarDays className="h-4 w-4" /> Дата
        </label>
        <input
          type="date"
          value={value.date}
          min={defaultDate()}
          onChange={(e) => onChange({ date: e.target.value, time: "" })}
          className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {/* Time slots */}
      <div>
        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Clock className="h-4 w-4" /> Время
        </label>
        <div className="grid max-h-44 grid-cols-4 gap-2 overflow-y-auto pr-1">
          {slots.map((slot) => (
            <button
              key={slot.value}
              type="button"
              disabled={slot.disabled}
              onClick={() => onChange({ time: slot.value })}
              className={cn(
                "h-9 rounded-lg border text-sm font-medium transition-colors",
                slot.disabled && "cursor-not-allowed opacity-35",
                !slot.disabled && value.time === slot.value
                  ? "border-brand-terracotta bg-brand-terracotta text-cream shadow-soft"
                  : "border-border bg-card hover:border-brand-terracotta/60 hover:text-brand-terracotta"
              )}
            >
              {slot.label}
            </button>
          ))}
        </div>
      </div>

      {/* Party size */}
      <div>
        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Users className="h-4 w-4" /> Гостей
        </label>
        <div className="flex flex-wrap gap-2">
          {PARTY_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onChange({ partySize: size })}
              className={cn(
                "h-9 w-11 rounded-lg border text-sm font-medium transition-colors",
                value.partySize === size
                  ? "border-brand-terracotta bg-brand-terracotta text-cream"
                  : "border-border bg-card hover:border-brand-terracotta/60"
              )}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Duration */}
      <div>
        <label className="mb-2 block text-sm font-medium text-muted-foreground">
          Длительность визита
        </label>
        <div className="grid grid-cols-4 gap-2">
          {DURATION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange({ duration: opt.value })}
              className={cn(
                "h-9 rounded-lg border text-xs font-medium transition-colors",
                value.duration === opt.value
                  ? "border-brand-gold bg-brand-gold text-espresso"
                  : "border-border bg-card hover:border-brand-gold"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        disabled={!canContinue}
        onClick={onContinue}
        className="w-full rounded-xl bg-brand-terracotta py-3 text-sm font-semibold text-cream shadow-soft transition-colors hover:bg-brand-terracotta-dark disabled:cursor-not-allowed disabled:opacity-50"
      >
        Выбрать стол на карте
      </button>
    </div>
  );
}
