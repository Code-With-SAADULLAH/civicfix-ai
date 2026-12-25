import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { CategoryIcon, CitizenText, cx, PriorityLabel, StatusBadge } from "@/components/ui";
import { areaName } from "@/lib/city";
import { isOpen, type Category, type Complaint, type Department, type Officer } from "@/lib/domain";
import { isOverdue } from "@/lib/filter";
import { formatDate, formatRelative } from "@/lib/format";

type Lookups = { categories: Category[]; departments: Department[]; officers: Officer[] };

/**
 * Complaints as a table. On narrow screens each row reflows into a block with the same information.
 * `compact` leaves out the columns that do not fit beside another panel.
 */
export function ComplaintTable({ items, lookups, caption, compact = false }: { items: Complaint[]; lookups: Lookups; caption: string; compact?: boolean }) {
  const th = "px-3 py-2.5 font-semibold first:pl-5 last:pr-5";
  const td = "xl:px-3 xl:py-3 xl:align-top xl:first:pl-5 xl:last:pr-5";
  return (
    <table className="w-full text-left text-[15px] max-xl:block">
      <caption className="sr-only">{caption}</caption>
      <thead className="border-b border-line bg-canvas text-sm text-muted max-xl:sr-only">
        <tr>
          <th scope="col" className={th}>Complaint</th>
          {!compact && <th scope="col" className={th}>Area</th>}
          <th scope="col" className={th}>Priority</th>
          <th scope="col" className={th}>Status</th>
          {!compact && <th scope="col" className={th}>Assigned to</th>}
          {!compact && <th scope="col" className={th}>Received</th>}
          <th scope="col" className={th}>Target</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line max-xl:block">
        {items.map((c) => {
          const late = isOverdue(c);
          const department = lookups.departments.find((d) => d.id === c.departmentId)?.name;
          const crew = lookups.officers.find((o) => o.id === c.officerId)?.name;
          return (
            <tr key={c.id} className="relative hover:bg-canvas max-xl:flex max-xl:flex-wrap max-xl:items-center max-xl:gap-x-4 max-xl:gap-y-2 max-xl:px-5 max-xl:py-4">
              <td className={cx(td, "max-xl:w-full")}>
                <span className="flex min-w-0 gap-3">
                  <CategoryIcon id={c.categoryId} className="mt-0.5 size-5 shrink-0 text-teal-700" />
                  <span className="min-w-0">
                    <Link href={`/admin/complaints/${c.id}`} className="font-semibold after:absolute after:inset-0"><CitizenText>{c.title}</CitizenText></Link>
                    <span className="mt-0.5 block text-sm text-muted">
                      {c.reference} · {lookups.categories.find((x) => x.id === c.categoryId)?.name ?? "Other"}{c.duplicateOf && " · duplicate"}
                      <span className={cx(!compact && "xl:hidden")}> · {areaName(c.area)}</span>
                    </span>
                  </span>
                </span>
              </td>
              {!compact && <td className={cx(td, "max-xl:hidden")}>{areaName(c.area)}</td>}
              <td className={td}><PriorityLabel priority={c.priority} /></td>
              <td className={td}><StatusBadge status={c.status} /></td>
              {!compact && (
                <td className={cx(td, "max-xl:hidden")}>
                  {department ? <>{department}<span className="block text-sm text-muted">{crew ?? "No crew yet"}</span></> : <span className="text-muted">Unassigned</span>}
                </td>
              )}
              {!compact && <td className={cx(td, "whitespace-nowrap max-xl:hidden")} title={formatDate(c.createdAt)}>{formatRelative(c.createdAt)}</td>}
              <td className={cx(td, "text-sm xl:whitespace-nowrap")}>
                {late ? (
                  <span className="inline-flex items-start gap-1.5 font-semibold text-danger">
                    <TriangleAlert aria-hidden className="mt-0.5 size-4" />
                    <span>Overdue<span className="font-normal xl:block"><span className="xl:hidden">, </span>due {formatRelative(c.dueAt)}</span></span>
                  </span>
                ) : isOpen(c.status) ? <>Due {formatRelative(c.dueAt)}</> : <span className="text-muted">{c.resolvedAt ? `Fixed ${formatDate(c.resolvedAt)}` : "Closed"}</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
