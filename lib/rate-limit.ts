import "server-only";
import { UserError } from "./domain";

const hits = new Map<string, number[]>();

/**
 * Best-effort limiter held in memory, per server instance. It slows password guessing and
 * runaway AI spend; a high-traffic deployment should add a shared limiter (e.g. Vercel WAF).
 */
export function rateLimit(key: string, max: number, windowMs: number, message: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new UserError(message);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, times] of hits) if (now - times[times.length - 1] > 3_600_000) hits.delete(k);
  }
}
