// Game dates are venue-local calendar days ("2026-11-21"), not instants, so they're read at
// noon UTC and formatted in UTC: the same day for every viewer.
const SHORT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const WEEKDAY = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });

const atNoon = (date: string) => new Date(`${date}T12:00:00Z`);

export const gameDateShort = (date: string): string => SHORT.format(atNoon(date));
export const gameDateWeekday = (date: string): string => WEEKDAY.format(atNoon(date));
