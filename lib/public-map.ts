import "server-only";
import type { MapHotspot, MapPoint } from "@/components/maps/complaint-map";
import { findHotspots } from "./analytics";
import { areaName } from "./city";
import { getCatalog } from "./data";
import { isOpen, STATUS_META, type PublicComplaint } from "./domain";
import { formatDate } from "./format";

/** Leaves out complaints that were settled long ago, so the map shows the present. */
export const recentOrOpen = (rows: PublicComplaint[], now = Date.now()) =>
  rows.filter((c) => isOpen(c.status) || now - Date.parse(c.createdAt) < 60 * 86_400_000);

/** Shapes complaints for the map, newest first. Pass `href` only where the viewer may open the complaint. */
export async function toMapData(rows: PublicComplaint[], href?: (id: string) => string) {
  const { category } = await getCatalog();
  const points: MapPoint[] = [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((c) => ({
    id: c.id, lat: c.lat, lng: c.lng, title: c.title, status: c.status,
    statusLabel: STATUS_META[c.status].label,
    critical: c.priority === "critical" && isOpen(c.status),
    meta: `${category(c.categoryId)?.name ?? "Other"} · ${areaName(c.area)} · ${formatDate(c.createdAt)}`,
    href: href?.(c.id),
  }));
  const hotspots: MapHotspot[] = findHotspots(rows).map((h) => ({
    lat: h.lat, lng: h.lng, radius: h.radius, count: h.count,
    label: `Mostly ${(category(h.topCategory)?.name ?? "other").toLowerCase()} in ${areaName(h.area)}. ${h.open} still open.`,
  }));
  return { points, hotspots };
}
