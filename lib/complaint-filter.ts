import { AREAS } from "./city";
import { PRIORITIES, STATUS_META, STATUSES } from "./domain";
import type { ComplaintFilter } from "./store/types";

export const SORTS = { newest: "Newest first", oldest: "Oldest first", priority: "Highest priority", due: "Target date" };
export const STATUS_FILTERS: Record<string, string> = {
  open: "All open",
  overdue: "Overdue",
  ...Object.fromEntries(STATUSES.map((s) => [s, STATUS_META[s].label])),
};

type Params = Record<string, string | string[] | undefined>;

/** Turns the address bar into a filter, ignoring any value that is not on the lists. */
export function parseFilter(params: Params) {
  const text = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : "");
  const page = Number(text("page"));
  return {
    q: text("q").trim().slice(0, 100) || undefined,
    status: (Object.hasOwn(STATUS_FILTERS, text("status")) ? text("status") : undefined) as ComplaintFilter["status"],
    category: /^[a-z_-]{1,40}$/.test(text("category")) ? text("category") : undefined,
    priority: PRIORITIES.find((p) => p === text("priority")),
    area: AREAS.find((a) => a.id === text("area"))?.id,
    sort: (Object.hasOwn(SORTS, text("sort")) ? text("sort") : "newest") as NonNullable<ComplaintFilter["sort"]>,
    page: Number.isInteger(page) && page > 0 && page < 100_000 ? page : 1,
  } satisfies ComplaintFilter;
}

/** The query for a link that keeps the current filter, with some values changed. */
export function filterQuery(filter: ReturnType<typeof parseFilter>, changes: Partial<ComplaintFilter> = {}) {
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries({ ...filter, page: undefined, ...changes })) {
    if (value && !(key === "sort" && value === "newest") && !(key === "page" && value === 1)) query[key] = String(value);
  }
  return query;
}
