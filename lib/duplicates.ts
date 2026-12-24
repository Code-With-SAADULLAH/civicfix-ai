import { distanceMeters } from "./city";
import { isOpen, type Status } from "./domain";

type Item = {
  id: string;
  title: string;
  description?: string;
  summaryEn?: string;
  categoryId: string;
  status: Status;
  lat: number;
  lng: number;
  createdAt: string;
};

export type DuplicateMatch<T> = { item: T; score: number; distance: number };

const RADIUS_M = 250;
const RECENT_MS = 45 * 24 * 3_600_000;
export const DUPLICATE_THRESHOLD = 0.6;

/** Trigrams work for Urdu, English and Roman Urdu without a dictionary. */
function trigrams(text: string) {
  const clean = ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const set = new Set<string>();
  for (let i = 0; i < clean.length - 2; i++) set.add(clean.slice(i, i + 3));
  return set;
}

/** Overlap relative to the shorter text, so a short title can match a long description. */
export function textSimilarity(a: string, b: string) {
  const x = trigrams(a);
  const y = trigrams(b);
  const smaller = Math.min(x.size, y.size);
  if (smaller < 4) return 0;
  let shared = 0;
  for (const g of x) if (y.has(g)) shared++;
  return shared / smaller;
}

const fullText = (i: Partial<Item>) => [i.title, i.description, i.summaryEn].filter(Boolean).join(" ");

/**
 * Finds likely repeats of one problem: same category, within 250 m, reported in the last
 * 45 days and still open. Being close matters most; similar wording adds to the score.
 */
export function findDuplicates<T extends Item>(
  target: Omit<Item, "status" | "createdAt" | "id" | "title"> & { id?: string; title?: string },
  candidates: T[],
  now = Date.now(),
): DuplicateMatch<T>[] {
  const text = fullText(target);
  return candidates
    .filter(
      (c) =>
        c.id !== target.id &&
        c.categoryId === target.categoryId &&
        isOpen(c.status) &&
        now - Date.parse(c.createdAt) < RECENT_MS,
    )
    .map((item) => {
      const distance = distanceMeters(target.lat, target.lng, item.lat, item.lng);
      const closeness = Math.max(0, 1 - distance / RADIUS_M);
      const score = closeness * 0.7 + textSimilarity(text, fullText(item)) * 0.3;
      return { item, distance, score };
    })
    .filter((m) => m.distance <= RADIUS_M && m.score >= DUPLICATE_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}
