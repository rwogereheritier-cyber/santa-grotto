// "Today" is always computed in the Asia/Dubai time zone.
// Safe to import from both server and client code.

const TZ = "Asia/Dubai";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 'YYYY-MM-DD' for the given moment, in Dubai. */
export function dubaiDay(date: Date = new Date()): string {
  return dayFormatter.format(date); // en-CA formats as YYYY-MM-DD
}

/**
 * Milliseconds until the next 05:00 in Dubai.
 * Dubai is UTC+4 all year (no daylight saving), so 05:00 Dubai = 01:00 UTC.
 */
export function msUntilNextDubai5am(now: Date = new Date()): number {
  const target = new Date(now);
  target.setUTCHours(1, 0, 0, 0);
  if (target.getTime() <= now.getTime()) target.setUTCDate(target.getUTCDate() + 1);
  return target.getTime() - now.getTime();
}

/** The `count` Dubai days before `today` ('YYYY-MM-DD'), newest first. */
export function daysBefore(today: string, count: number): string[] {
  const base = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) =>
    new Date(base - (i + 1) * 86_400_000).toISOString().slice(0, 10),
  );
}
