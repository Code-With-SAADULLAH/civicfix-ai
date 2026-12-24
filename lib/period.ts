import "server-only";
import { AREAS } from "./city";
import type { Period } from "./analytics";
import { store } from "./data";

const DAY = 86_400_000;

/**
 * Complaints received in the period (`rows`) and in the equally long one before it (`previous`).
 * `history` reaches back further, so the trend can count older complaints resolved in the period.
 */
export async function loadPeriod(period: Period, area?: string) {
  const now = Date.now();
  const days = period === "all" ? null : Number(period);
  const all = await store.listAll(days ? new Date(now - Math.max(2 * days, 180) * DAY) : null);
  const history = AREAS.some((a) => a.id === area) ? all.filter((c) => c.area === area) : all;
  const start = days ? now - days * DAY : 0;
  const received = (from: number, to: number) =>
    history.filter((c) => Date.parse(c.createdAt) >= from && Date.parse(c.createdAt) < to);
  const rows = received(start, Infinity);
  // Comparing with a period the service only partly covered would invent a rise.
  const covered = days && all.some((c) => Date.parse(c.createdAt) < start - 0.9 * days * DAY);
  const first = Math.min(...rows.map((c) => Date.parse(c.createdAt)), now);
  return {
    now,
    rows,
    history,
    previous: covered ? received(start - days * DAY, start) : [],
    days: days ?? Math.max(7, Math.ceil((now - first) / DAY)),
  };
}
