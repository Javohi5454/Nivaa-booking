export interface TimeSlot {
  label: string;
  value: string;
  disabled: boolean;
}

const OPEN_HOUR = 12;
const CLOSE_HOUR = 24;

/** `YYYY-MM-DD` from a local date. */
export function toDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function defaultDate(): string {
  return toDateInput(new Date());
}

/** Nearest upcoming half-hour slot (e.g. 19:30). */
export function defaultTime(): string {
  const now = new Date();
  const minute = now.getMinutes();
  const next = minute < 30 ? 30 : 60;
  const base = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours(),
    0,
    0,
    0
  );
  base.setMinutes(next);
  return `${String(base.getHours()).padStart(2, "0")}:${String(
    base.getMinutes()
  ).padStart(2, "0")}`;
}

/** Build half-hour booking slots, disabling ones already in the past for today. */
export function buildSlots(date: string): TimeSlot[] {
  const isToday = date === toDateInput(new Date());
  const now = new Date();
  const slots: TimeSlot[] = [];

  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour += 1) {
    for (const minute of [0, 30]) {
      const value = `${String(hour).padStart(2, "0")}:${String(minute).padStart(
        2,
        "0"
      )}`;
      const start = new Date(`${date}T${value}:00`);
      slots.push({
        label: value,
        value,
        disabled: isToday && start.getTime() <= now.getTime(),
      });
    }
  }

  return slots;
}

export const PARTY_SIZES = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12];

export const DURATION_OPTIONS = [
  { label: "1 час", value: 60 },
  { label: "1,5 часа", value: 90 },
  { label: "2 часа", value: 120 },
  { label: "3 часа", value: 180 },
];
