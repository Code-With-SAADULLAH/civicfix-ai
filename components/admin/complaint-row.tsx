import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { CategoryIcon, CitizenText, PriorityLabel, StatusBadge } from "@/components/ui";
import { areaName } from "@/lib/city";
import type { Complaint } from "@/lib/domain";
import { isOverdue } from "@/lib/filter";
import { formatRelative } from "@/lib/format";

/** One complaint in a list. A single layout that reflows, so phones get the same information. */
export function ComplaintRow({ c, category, department }: { c: Complaint; category?: string; department?: string }) {
  const late = isOverdue(c);
  return (
    <li className="relative grid gap-x-6 gap-y-2 px-5 py-4 hover:bg-brand-50 md:grid-cols-[1fr_7rem_11rem] md:items-center">
      <div className="flex min-w-0 gap-3">
        <CategoryIcon id={c.categoryId} className="mt-0.5 size-5 shrink-0 text-brand-600" />
        <div className="min-w-0">
          <Link href={`/admin/complaints/${c.id}`} className="font-semibold after:absolute after:inset-0">
            <CitizenText>{c.title}</CitizenText>
          </Link>
          <p className="mt-0.5 text-sm text-muted">
            {c.reference} · {category ?? "Other"} · {areaName(c.area)} · {formatRelative(c.createdAt)}
            {department && ` · ${department}`}
            {c.duplicateOf && " · duplicate"}
          </p>
        </div>
      </div>
      <PriorityLabel priority={c.priority} />
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={c.status} />
        {late && (
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#b3261e]">
            <TriangleAlert aria-hidden className="size-4" />Overdue
          </span>
        )}
      </div>
    </li>
  );
}
