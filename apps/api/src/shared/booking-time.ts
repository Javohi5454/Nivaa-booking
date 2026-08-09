import { BadRequestException } from "@nestjs/common";

const DEFAULT_TIMEZONE = "Asia/Tashkent";
const DEFAULT_DURATION_MINUTES = 120;
const ISO_WITH_OFFSET_RE = /(?:Z|[+-]\d{2}:?\d{2})$/;

function parseLocalDateTime(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?$/.exec(value);
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: match[6] ? Number(match[6]) : 0
  };
}

function getTimeZoneOffsetMs(utcDate: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(utcDate);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const asUtc = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second)
    );
    return asUtc - utcDate.getTime();
  } catch {
    throw new BadRequestException("Invalid timezone");
  }
}

export function parseBookingStartsAt(value: string, timezone = DEFAULT_TIMEZONE) {
  if (ISO_WITH_OFFSET_RE.test(value)) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException("Invalid startsAt");
    }
    return parsed;
  }

  const local = parseLocalDateTime(value);
  if (!local) {
    throw new BadRequestException("Invalid startsAt");
  }

  const guessedUtc = new Date(Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second));
  const offsetMs = getTimeZoneOffsetMs(guessedUtc, timezone);
  const parsed = new Date(guessedUtc.getTime() - offsetMs);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException("Invalid startsAt");
  }
  return parsed;
}

export function getBookingDurationMinutes(durationMinutes?: number) {
  return durationMinutes && durationMinutes >= 30 ? durationMinutes : DEFAULT_DURATION_MINUTES;
}
