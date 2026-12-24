import { areaName, CITY, distanceMeters } from "./city";
import {
  isOpen,
  PRIORITIES,
  STATUSES,
  type Category,
  type Complaint,
  type Department,
  type Priority,
  type Status,
} from "./domain";
import { isOverdue } from "./filter";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const PERIODS = { "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days", all: "All time" } as const;
export type Period = keyof typeof PERIODS;
export const isPeriod = (v: unknown): v is Period => typeof v === "string" && v in PERIODS;

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: CITY.timeZone });
export const dayKey = (t: number) => dayFormat.format(t);

export function median(values: number[]) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const hoursToResolve = (c: Complaint) => (Date.parse(c.resolvedAt!) - Date.parse(c.createdAt)) / HOUR;

/**
 * All figures describe complaints *received* in the period.
 * - resolution rate: resolved ÷ received, leaving out complaints closed without action
 * - on time: resolved by the target date ÷ (resolved + still open but overdue)
 */
export function summarize(rows: Complaint[], now = Date.now()) {
  const resolved = rows.filter((c) => c.status === "resolved" && c.resolvedAt);
  const overdue = rows.filter((c) => isOverdue(c, now)).length;
  const onTime = resolved.filter((c) => c.resolvedAt! <= c.dueAt).length;
  const actionable = rows.filter((c) => c.status !== "rejected").length;
  return {
    received: rows.length,
    open: rows.filter((c) => isOpen(c.status)).length,
    resolved: resolved.length,
    overdue,
    criticalOpen: rows.filter((c) => isOpen(c.status) && c.priority === "critical").length,
    resolutionRate: actionable ? resolved.length / actionable : null,
    onTimeRate: resolved.length + overdue ? onTime / (resolved.length + overdue) : null,
    medianHours: median(resolved.map(hoursToResolve)),
  };
}
export type Summary = ReturnType<typeof summarize>;

/** Complaints received and resolved per day, or per week for ranges over 45 days. */
export function trend(rows: Complaint[], days: number, now = Date.now()) {
  const step = days > 45 ? 7 : 1;
  const count = Math.ceil(days / step);
  const buckets = Array.from({ length: count }, (_, i) => {
    const end = now - (count - 1 - i) * step * DAY;
    return { date: dayKey(end - (step - 1) * DAY), received: 0, resolved: 0 };
  });
  const place = (iso: string, key: "received" | "resolved") => {
    const daysAgo = Math.round((Date.parse(dayKey(now)) - Date.parse(dayKey(Date.parse(iso)))) / DAY);
    const index = count - 1 - Math.floor(daysAgo / step);
    if (index >= 0 && index < count) buckets[index][key]++;
  };
  for (const c of rows) {
    place(c.createdAt, "received");
    if (c.resolvedAt) place(c.resolvedAt, "resolved");
  }
  return { step, buckets };
}

export function countBy<K extends string>(rows: Complaint[], key: (c: Complaint) => K) {
  const counts = new Map<K, number>();
  for (const c of rows) counts.set(key(c), (counts.get(key(c)) ?? 0) + 1);
  return counts;
}

export const byStatus = (rows: Complaint[]): { status: Status; count: number }[] => {
  const counts = countBy(rows, (c) => c.status);
  return STATUSES.map((status) => ({ status, count: counts.get(status) ?? 0 }));
};

export const byPriority = (rows: Complaint[]): { priority: Priority; count: number }[] => {
  const counts = countBy(rows, (c) => c.priority);
  return PRIORITIES.map((priority) => ({ priority, count: counts.get(priority) ?? 0 })).reverse();
};

export function byCategory(rows: Complaint[], categories: Category[], now = Date.now()) {
  return categories
    .map((c) => ({ id: c.id, name: c.name, ...summarize(rows.filter((r) => r.categoryId === c.id), now) }))
    .filter((c) => c.received > 0)
    .sort((a, b) => b.received - a.received);
}

export function byArea(rows: Complaint[], now = Date.now()) {
  return [...new Set(rows.map((r) => r.area))]
    .map((id) => ({ id, name: areaName(id), ...summarize(rows.filter((r) => r.area === id), now) }))
    .sort((a, b) => b.received - a.received);
}

export function byDepartment(rows: Complaint[], departments: Department[], categories: Category[], now = Date.now()) {
  const home = new Map(categories.map((c) => [c.id, c.departmentId]));
  return departments
    .map((d) => ({
      id: d.id,
      name: d.name,
      ...summarize(rows.filter((r) => (r.departmentId ?? home.get(r.categoryId)) === d.id), now),
    }))
    .filter((d) => d.received > 0)
    .sort((a, b) => b.received - a.received);
}

type Point = { lat: number; lng: number; status: Status; categoryId: string; area: string };
export type Hotspot = {
  lat: number; lng: number; radius: number; count: number; open: number; area: string; topCategory: string;
};

/**
 * Greedy density clustering: repeatedly take the point with the most neighbours within
 * `radius` metres and turn that neighbourhood into a hotspot, until none has `min` members.
 */
export function findHotspots(points: Point[], { radius = 450, min = 5, limit = 8 } = {}): Hotspot[] {
  const mode = (values: string[]) => {
    const counts = new Map<string, number>();
    for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0][0];
  };
  let rest = points.slice(0, 3000);
  const found: Hotspot[] = [];
  while (found.length < limit && rest.length >= min) {
    let best: Point[] = [];
    for (const p of rest) {
      // Cheap latitude check first; one degree of latitude is about 111 km.
      const near = rest.filter(
        (q) => Math.abs(q.lat - p.lat) * 111_000 <= radius && distanceMeters(p.lat, p.lng, q.lat, q.lng) <= radius,
      );
      if (near.length > best.length) best = near;
    }
    if (best.length < min) break;
    const lat = best.reduce((s, p) => s + p.lat, 0) / best.length;
    const lng = best.reduce((s, p) => s + p.lng, 0) / best.length;
    found.push({
      lat, lng,
      radius: Math.max(150, ...best.map((p) => distanceMeters(lat, lng, p.lat, p.lng))),
      count: best.length,
      open: best.filter((p) => isOpen(p.status)).length,
      area: mode(best.map((p) => p.area)),
      topCategory: mode(best.map((p) => p.categoryId)),
    });
    const members = new Set(best);
    rest = rest.filter((p) => !members.has(p));
  }
  return found;
}

export type Insight = { title: string; detail: string; action: string };

/** The figures behind the insights, whoever writes them. Contains no personal data. */
export function buildStats(
  rows: Complaint[], previous: Complaint[], categories: Category[], departments: Department[],
  period: string, now = Date.now(),
) {
  const round = (s: Summary) => ({
    received: s.received, open: s.open, resolved: s.resolved, overdue: s.overdue, critical_open: s.criticalOpen,
    resolution_rate_pct: s.resolutionRate === null ? null : Math.round(s.resolutionRate * 100),
    on_time_pct: s.onTimeRate === null ? null : Math.round(s.onTimeRate * 100),
    median_hours_to_resolve: s.medianHours === null ? null : Math.round(s.medianHours),
  });
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return {
    period,
    overall: round(summarize(rows, now)),
    previous_period: previous.length ? round(summarize(previous, now)) : null,
    categories: byCategory(rows, categories, now).map((c) => ({ name: c.name, ...round(c) })),
    areas: byArea(rows, now).slice(0, 8).map((a) => ({ name: a.name, ...round(a) })),
    departments: byDepartment(rows, departments, categories, now).map((d) => ({ name: d.name, ...round(d) })),
    hotspots: findHotspots(rows).slice(0, 5).map((h) => ({
      area: areaName(h.area), complaints: h.count, open: h.open, main_category: names.get(h.topCategory),
    })),
  };
}
export type Stats = ReturnType<typeof buildStats>;

/** Observations computed directly from the figures, available without an AI key. */
export function ruleInsights(s: Stats): Insight[] {
  const out: Insight[] = [];
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  if (!s.overall.received) return out;

  if (s.overall.critical_open) {
    out.push({
      title: `${plural(s.overall.critical_open, "critical complaint")} still open`,
      detail: "Critical complaints describe an immediate danger to people, such as open manholes or live wires.",
      action: "Clear these before any other work today.",
    });
  }
  const spot = s.hotspots[0];
  if (spot) {
    out.push({
      title: `${spot.area} has the densest cluster`,
      detail: `${plural(spot.complaints, "complaint")} within a few hundred metres, mostly ${spot.main_category?.toLowerCase()}. ${spot.open} still open.`,
      action: "Send one crew to inspect the whole cluster instead of handling reports one at a time.",
    });
  }
  const late = [...s.categories].filter((c) => c.overdue > 0).sort((a, b) => b.overdue - a.overdue)[0];
  if (late) {
    out.push({
      title: `${late.name} has the most overdue work`,
      detail: `${late.overdue} of ${s.overall.overdue} overdue complaints are in this category${late.on_time_pct === null ? "" : `, and ${late.on_time_pct}% are handled on time`}.`,
      action: "Review crew capacity or the target time for this category.",
    });
  }
  const before = s.previous_period?.received;
  if (before && before >= 10) {
    const change = Math.round(((s.overall.received - before) / before) * 100);
    if (Math.abs(change) >= 10) {
      out.push({
        title: `Complaints ${change > 0 ? "rose" : "fell"} ${Math.abs(change)}%`,
        detail: `${s.overall.received} received, compared with ${before} in the previous period.`,
        action: change > 0 ? "Check which category is driving the rise in the chart below." : "Use the spare capacity to reduce overdue work.",
      });
    }
  }
  const slow = s.categories
    .filter((c) => c.resolved >= 5 && c.median_hours_to_resolve !== null)
    .sort((a, b) => b.median_hours_to_resolve! - a.median_hours_to_resolve!)[0];
  if (slow) {
    out.push({
      title: `${slow.name} takes longest to fix`,
      detail: `Half of these complaints take more than ${Math.round(slow.median_hours_to_resolve! / 24)} days, based on ${slow.resolved} resolved.`,
      action: "Look for a common delay, such as materials or contractor approval.",
    });
  }
  return out.slice(0, 5);
}

/** How many complaints wait for a decision, are being worked on, are resolved or were closed. */
export function stages(rows: Complaint[]) {
  const of = (...statuses: Status[]) => rows.filter((c) => statuses.includes(c.status)).length;
  return {
    waiting: of("submitted", "in_review"),
    active: of("assigned", "in_progress"),
    resolved: of("resolved"),
    closed: of("rejected"),
  };
}
