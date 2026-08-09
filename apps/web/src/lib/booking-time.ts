/** Default restaurant timezone used by the API when a guest omits one. */
const DEFAULT_TIMEZONE = "Asia/Tashkent";

/**
 * IANA timezone of the guest's device. Falls back to the restaurant default
 * (Asia/Tashkent) when unavailable (SSR, exotic browsers).
 */
export function getBookingTimezone(): string {
  if (typeof window !== "undefined") {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) return tz;
    } catch {
      // fall through to the default
    }
  }
  return DEFAULT_TIMEZONE;
}

/**
 * Local wall-clock ISO datetime (`YYYY-MM-DDTHH:mm:ss`) for a `date`/`time`
 * pair. The API converts it to an absolute instant using the `timezone` it is
 * sent with, so we must NOT append `Z`/`:00.000Z` here — that would silently
 * shift the reservation by the device's UTC offset.
 */
export function toLocalStartsAt(date: string, time: string): string {
  return `${date}T${time}:00`;
}