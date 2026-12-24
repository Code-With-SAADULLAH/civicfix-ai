import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDemoMode } from "./config";
import { dataDir } from "./store/data-dir";

let cached: string | undefined;

/**
 * SESSION_SECRET when set. Without it, demo mode keeps a generated secret beside its data file
 * so sign-ins survive a restart, and Supabase mode uses a per-process one (it only signs
 * AI drafts there; a mismatch just means the analysis runs again).
 */
function secret() {
  if (cached) return cached;
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv) {
    if (fromEnv.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters long.");
    return (cached = fromEnv);
  }
  const fresh = randomBytes(32).toString("hex");
  if (!isDemoMode) return (cached = fresh);
  const file = join(dataDir(), "session-secret");
  if (!existsSync(file)) {
    mkdirSync(dataDir(), { recursive: true });
    writeFileSync(file, fresh, { mode: 0o600 });
  }
  return (cached = readFileSync(file, "utf8").trim());
}

const mac = (body: string, purpose: string) =>
  createHmac("sha256", secret()).update(`${purpose}:${body}`).digest("base64url");

export function signToken(purpose: string, payload: unknown, ttlSeconds: number) {
  const body = Buffer.from(
    JSON.stringify({ p: payload, e: Math.floor(Date.now() / 1000) + ttlSeconds }),
  ).toString("base64url");
  return `${body}.${mac(body, purpose)}`;
}

export function readToken<T>(purpose: string, token: string | undefined | null): T | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(mac(body, purpose));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { p, e } = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return typeof e === "number" && e > Date.now() / 1000 ? (p as T) : null;
  } catch {
    return null;
  }
}
