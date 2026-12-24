import { isOpen, PRIORITY_META, type Complaint } from "./domain";
import type { ComplaintFilter } from "./store/types";

export const isOverdue = (c: Pick<Complaint, "status" | "dueAt">, now = Date.now()) =>
  isOpen(c.status) && Date.parse(c.dueAt) < now;

export function applyFilter(rows: Complaint[], f: ComplaintFilter, now = Date.now()) {
  const q = f.q?.trim().toLowerCase();
  const items = rows.filter(
    (c) =>
      (!f.status ||
        (f.status === "open"
          ? isOpen(c.status)
          : f.status === "overdue"
            ? isOverdue(c, now)
            : c.status === f.status)) &&
      (!f.category || c.categoryId === f.category) &&
      (!f.priority || c.priority === f.priority) &&
      (!f.area || c.area === f.area) &&
      (!q ||
        [c.reference, c.title, c.description, c.address].some((v) => v.toLowerCase().includes(q))),
  );
  const newest = (a: Complaint, b: Complaint) => b.createdAt.localeCompare(a.createdAt);
  const order: Record<NonNullable<ComplaintFilter["sort"]>, typeof newest> = {
    newest,
    oldest: (a, b) => -newest(a, b),
    priority: (a, b) => PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank || newest(a, b),
    due: (a, b) => a.dueAt.localeCompare(b.dueAt),
  };
  return items.sort(order[f.sort ?? "newest"]);
}

export const recentSince = (days: number) => new Date(Date.now() - days * 86_400_000);
