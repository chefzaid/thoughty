const DAY_MS = 86_400_000;

/** Formats a UTC `Date` as `YYYY-MM-DD`. */
export function isoUtcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Shifts a `YYYY-MM-DD` date string by `days` calendar days in UTC. */
export function addIsoDays(day: string, days: number): string {
  return isoUtcDay(new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS));
}
