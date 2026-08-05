"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";

export interface GuestDetails {
  firstName: string;
  lastName?: string;
  phone: string;
  comment?: string;
}

interface GuestFormProps {
  submitting: boolean;
  onSubmit: (details: GuestDetails) => void;
  onBack: () => void;
}

const inputClass =
  "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

export function GuestForm({ submitting, onSubmit, onBack }: GuestFormProps) {
  const [form, setForm] = useState<GuestDetails>({
    firstName: "",
    lastName: "",
    phone: "",
    comment: "",
  });
  const [touched, setTouched] = useState(false);

  const firstNameMissing = !form.firstName.trim();
  const phoneMissing = !form.phone.trim();
  const canSubmit = !firstNameMissing && !phoneMissing;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (canSubmit) onSubmit(form);
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
            Имя <span className="text-brand-terracotta">*</span>
          </label>
          <input
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            className={inputClass}
            placeholder="Иван"
            autoComplete="given-name"
          />
          {touched && firstNameMissing && (
            <p className="mt-1 text-xs text-destructive">Укажите имя</p>
          )}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
            Фамилия
          </label>
          <input
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            className={inputClass}
            placeholder="Иванов"
            autoComplete="family-name"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
          Телефон <span className="text-brand-terracotta">*</span>
        </label>
        <input
          type="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className={inputClass}
          placeholder="+998901234567"
          autoComplete="tel"
          inputMode="tel"
        />
        {touched && phoneMissing && (
          <p className="mt-1 text-xs text-destructive">Укажите телефон</p>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-muted-foreground">
          Комментарий
        </label>
        <textarea
          value={form.comment}
          onChange={(e) => setForm({ ...form, comment: e.target.value })}
          rows={3}
          className="w-full rounded-xl border border-input bg-card px-3 py-2 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="Особые пожелания: детский стул, у окна..."
        />
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary"
        >
          <ArrowLeft className="h-4 w-4" /> Назад
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="h-11 flex-1 rounded-xl bg-brand-terracotta px-4 text-sm font-semibold text-cream shadow-soft transition-colors hover:bg-brand-terracotta-dark disabled:opacity-50"
        >
          {submitting ? "Бронируем..." : "Забронировать стол"}
        </button>
      </div>
    </form>
  );
}
