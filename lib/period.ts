import "server-only";
import { AREAS } from "./city";
import type { Period } from "./analytics";
import { store } from "./data";

const DAY = 86_400_000;

/** Complaints received in the period, and in the equally long period before it. */
export async function loadPeriod(period: Period, area?: string) {
  const now = Date.now();
  const days = period === "all" ? null : Number(period);
  const all = await store.listAll(days ? new Date(now - 2 * days * DAY) : null);
  const inArea = AREAS.some((a) => a.id === area) ? all.filter((c) => c.area === area) : all;
  const start = days ? now - days * DAY : 0;
  const rows = inArea.filter((c) => Date.parse(c.createdAt) >= start);
  const first = Math.min(...rows.map((c) => Date.parse(c.createdAt)), now);
  return {
    now,
    rows,
    previous: days ? inArea.filter((c) => Date.parse(c.createdAt) < start) : [],
    days: days ?? Math.max(7, Math.ceil((now - first) / DAY)),
  };
}
