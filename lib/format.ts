import { CITY } from "./city";

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: CITY.timeZone });
const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: CITY.timeZone,
});

export const formatDate = (iso: string) => date.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

export function formatHours(hours: number | null) {
  if (hours === null) return "–";
  if (hours < 1) return "under 1 h";
  if (hours < 48) return `${Math.round(hours)} h`;
  const days = hours / 24;
  return `${days < 10 ? Number(days.toFixed(1)) : Math.round(days)} days`;
}

export const formatPercent = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)}%`);

/** "3 hours ago" or "in 2 days". Call it on the server: it depends on the current time. */
export function formatRelative(iso: string, now = Date.now()) {
  const diff = Date.parse(iso) - now;
  const abs = Math.abs(diff);
  const [value, unit] =
    abs < 60_000 ? [0, "minute"] as const
    : abs < 3_600_000 ? [Math.round(diff / 60_000), "minute"] as const
    : abs < 86_400_000 ? [Math.round(diff / 3_600_000), "hour"] as const
    : [Math.round(diff / 86_400_000), "day"] as const;
  if (value === 0 && unit === "minute") return "just now";
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(value, unit);
}
