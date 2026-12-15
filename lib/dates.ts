/**
 * Date helpers for Nautilus Transfers.
 *
 * All operational dates (transfer dates, "today", form defaults) are
 * Croatian local dates. Never use `toISOString().split("T")[0]` for
 * these: that returns the UTC date, which is the previous day between
 * midnight and 01:00 (02:00 in summer) in Croatia, and on Vercel's
 * servers (UTC) it is always the UTC date.
 */

export const APP_TIME_ZONE = "Europe/Zagreb";

const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Returns the Croatian calendar date of `date` as "YYYY-MM-DD". */
export function toDateKey(date: Date = new Date()): string {
  return dateKeyFormatter.format(date);
}

/** Today's date in Croatia as "YYYY-MM-DD". */
export function todayKey(): string {
  return toDateKey(new Date());
}

/** Adds whole days to a "YYYY-MM-DD" key and returns a new key. */
export function addDaysToKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return utc.toISOString().slice(0, 10);
}
