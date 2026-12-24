import { describe, expect, it } from "vitest";
import { buildStats, findHotspots, median, ruleInsights, summarize, trend } from "@/lib/analytics";
import { CATEGORIES, DEPARTMENTS } from "@/lib/catalog";
import { distanceMeters, isInCity, nearestArea } from "@/lib/city";
import type { Complaint } from "@/lib/domain";
import { findDuplicates, textSimilarity } from "@/lib/duplicates";
import { applyFilter } from "@/lib/filter";
import { normalizeReference } from "@/lib/reference";
import { buildSeed } from "@/lib/store/seed";

const NOW = Date.parse("2026-12-24T12:00:00Z");
const ago = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();
const make = (over: Partial<Complaint>): Complaint => ({
  id: crypto.randomUUID(), reference: "CFX-2222222", citizenId: "x", title: "Open manhole near market",
  description: "The manhole cover is missing", language: "en", categoryId: "drainage", priority: "high",
  status: "submitted", lat: 31.51, lng: 74.34, address: "", area: "gulberg", hasImage: false,
  departmentId: null, officerId: null, duplicateOf: null, ai: null, createdAt: ago(10), updatedAt: ago(10),
  dueAt: ago(-62), resolvedAt: null, ...over,
});

describe("duplicates", () => {
  const target = { categoryId: "drainage", lat: 31.51, lng: 74.34, description: "manhole cover missing near the market" };
  it("matches the same problem at the same place", () => {
    const [m] = findDuplicates(target, [make({ lat: 31.5102 })], NOW);
    expect(m.distance).toBeLessThan(30);
  });
  it.each([
    ["another category", { categoryId: "roads" }],
    ["600 m away", { lat: 31.5154 }],
    ["already resolved", { status: "resolved" as const }],
    ["two months old", { createdAt: ago(24 * 60) }],
  ])("ignores a complaint that is %s", (_n, over) => {
    expect(findDuplicates(target, [make(over)], NOW)).toEqual([]);
  });
  it("compares Urdu text", () => {
    expect(textSimilarity("گلی میں کچرے کا ڈھیر", "ہماری گلی میں کچرے کا بڑا ڈھیر ہے")).toBeGreaterThan(0.6);
    expect(textSimilarity("گلی میں کچرے کا ڈھیر", "اسٹریٹ لائٹ خراب")).toBeLessThan(0.2);
  });
});

describe("analytics", () => {
  const rows = [
    make({ status: "resolved", createdAt: ago(50), resolvedAt: ago(40), dueAt: ago(0) }), // on time, 10 h
    make({ status: "resolved", createdAt: ago(100), resolvedAt: ago(70), dueAt: ago(80) }), // late, 30 h
    make({ createdAt: ago(100), dueAt: ago(28), priority: "critical" }), // open and overdue
    make({ status: "rejected" }),
  ];
  it("computes the headline figures", () => {
    const s = summarize(rows, NOW);
    expect(s).toMatchObject({ received: 4, open: 1, resolved: 2, overdue: 1, criticalOpen: 1, medianHours: 20 });
    expect(s.resolutionRate).toBeCloseTo(2 / 3);
    expect(s.onTimeRate).toBeCloseTo(1 / 3);
  });
  it("handles empty data", () => {
    expect(summarize([], NOW)).toMatchObject({ resolutionRate: null, onTimeRate: null, medianHours: null });
    expect(ruleInsights(buildStats([], [], CATEGORIES, DEPARTMENTS, "x", NOW))).toEqual([]);
    expect(median([])).toBeNull();
  });
  it.each([7, 30, 90])("places every complaint of the last %i days in the trend", (days) => {
    const t = trend(rows, days, NOW);
    expect(t.buckets.reduce((s, b) => s + b.received, 0)).toBe(4);
    expect(t.buckets.reduce((s, b) => s + b.resolved, 0)).toBe(2);
  });
  it("finds a cluster and ignores scattered points", () => {
    const cluster = Array.from({ length: 6 }, (_, i) => make({ lat: 31.51 + i * 0.0004 }));
    const scattered = Array.from({ length: 6 }, (_, i) => make({ lat: 31.3 + i * 0.05, lng: 74.1 }));
    const spots = findHotspots([...cluster, ...scattered]);
    expect(spots).toHaveLength(1);
    expect(spots[0]).toMatchObject({ count: 6, area: "gulberg", topCategory: "drainage" });
  });
});

describe("filtering, places and references", () => {
  it("filters and sorts", () => {
    const rows = [make({ priority: "low", dueAt: ago(5) }), make({ priority: "critical" }), make({ status: "resolved" })];
    expect(applyFilter(rows, { status: "overdue" }, NOW)).toHaveLength(1);
    expect(applyFilter(rows, { status: "open", sort: "priority" }, NOW)[0].priority).toBe("critical");
    expect(applyFilter(rows, { q: "MANHOLE" }, NOW)).toHaveLength(3);
  });
  it("knows the city", () => {
    expect(nearestArea(31.512, 74.345).id).toBe("gulberg");
    expect(isInCity(24.86, 67.0)).toBe(false);
    expect(distanceMeters(31.5, 74.3, 31.51, 74.3)).toBeCloseTo(1112, -1);
  });
  it("accepts references as people type them", () => {
    for (const v of ["CFX-7K3M9QA", "cfx 7k3m9qa", "7k3m9qa", " CFX7K3M9QA "]) {
      expect(normalizeReference(v)).toBe("CFX-7K3M9QA");
    }
  });
});

describe("demo data", () => {
  const seed = buildSeed(NOW);
  it("is consistent", () => {
    expect(new Set(seed.complaints.map((c) => c.reference)).size).toBe(seed.complaints.length);
    for (const c of seed.complaints) {
      expect(isInCity(c.lat, c.lng)).toBe(true);
      expect(Date.parse(c.createdAt)).toBeLessThanOrEqual(NOW);
      expect(c.status === "resolved").toBe(Boolean(c.resolvedAt));
    }
    expect(seed.events.every((e) => Date.parse(e.createdAt) <= NOW + 1000)).toBe(true);
  });
  it("gives every part of the dashboard something to show", () => {
    const s = summarize(seed.complaints, NOW);
    expect(s.open).toBeGreaterThan(15);
    expect(s.overdue).toBeGreaterThan(3);
    expect(findHotspots(seed.complaints).length).toBeGreaterThan(2);
    expect(seed.notifications.length).toBeGreaterThan(5);
  });
});
