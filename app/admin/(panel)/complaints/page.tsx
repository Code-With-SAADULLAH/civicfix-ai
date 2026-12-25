import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { ComplaintTable } from "@/components/admin/complaint-table";
import { SampleTag } from "@/components/demo-banner";
import { cx, EmptyState, ListSkeleton, PageTitle } from "@/components/ui";
import { SelectField } from "@/components/ui/select-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { AREAS } from "@/lib/city";
import { filterQuery, parseFilter, SORTS } from "@/lib/complaint-filter";
import { getCatalog, requireAdmin, store } from "@/lib/data";
import { PRIORITIES, PRIORITY_META } from "@/lib/domain";

export const metadata: Metadata = { title: "Complaints" };

const PAGE_SIZE = 20;
const pathname = "/admin/complaints";
const QUEUES = [
  [undefined, "All"], ["submitted", "New"], ["in_review", "Under review"], ["assigned", "Assigned"],
  ["in_progress", "In progress"], ["overdue", "Overdue"], ["resolved", "Resolved"], ["rejected", "Closed"], ["open", "All open"],
] as const;

async function Results({ searchParams }: Pick<PageProps<"/admin/complaints">, "searchParams">) {
  await requireAdmin();
  const filter = parseFilter(await searchParams);
  const [{ items, total }, { categories, departments }, officers, counts] = await Promise.all([
    store.search({ ...filter, pageSize: PAGE_SIZE }), getCatalog(), store.listOfficers(),
    // Counts respect the other filters, so each tab says what a click will show.
    Promise.all(QUEUES.map(([status]) => store.search({ ...filter, status, page: 1, pageSize: 1 }).then((r) => r.total))),
  ]);
  const query = filterQuery(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Object.keys(query).some((k) => k !== "sort" && k !== "status");
  return (
    <>
      <nav aria-label="Queues" className="mb-4 flex overflow-x-auto border-b border-line">
        {QUEUES.map(([status, label], i) => {
          const active = filter.status === status;
          return (
            <Link key={label} href={{ pathname, query: filterQuery(filter, { status }) }} aria-current={active ? "page" : undefined}
              className={cx("-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-[15px] font-semibold whitespace-nowrap -outline-offset-4", active ? "border-teal-700 text-teal-700" : "border-transparent text-muted hover:text-ink")}>
              {label}
              <span className={cx("rounded-full px-2 py-0.5 text-xs tabular-nums", status === "overdue" && counts[i] > 0 ? "bg-[#fbe4e1] text-danger" : active ? "bg-teal-100" : "bg-[#e6ebf1] text-ink")}>{counts[i]}</span>
            </Link>
          );
        })}
      </nav>
      <Form action={pathname} key={JSON.stringify(query)} className="card flex flex-wrap items-end gap-3 p-4">
        <div className="w-full lg:w-auto lg:min-w-64 lg:flex-1">
          <label htmlFor="q" className="label">Search</label>
          <input id="q" name="q" type="search" defaultValue={filter.q} placeholder="Reference, words or place" className="input" />
        </div>
        {filter.status && <input type="hidden" name="status" value={filter.status} />}
        <SelectField label="Category" name="category" value={filter.category} all="Any category" options={categories.map((c) => [c.id, c.name])} />
        <SelectField label="Priority" name="priority" value={filter.priority} all="Any priority" options={PRIORITIES.map((p) => [p, PRIORITY_META[p].label])} />
        <SelectField label="Area" name="area" value={filter.area} all="Any area" options={AREAS.map((a) => [a.id, a.name])} />
        <SelectField label="Sort by" name="sort" value={filter.sort} options={Object.entries(SORTS)} />
        <SubmitButton>Apply</SubmitButton>
        {filtered && <Link href={{ pathname, query: filter.status ? { status: filter.status } : {} }} className="btn-ghost">Clear</Link>}
      </Form>

      <p role="status" className="mt-5 mb-3 text-muted"><strong className="text-ink">{total}</strong> complaint{total === 1 ? "" : "s"}</p>
      {items.length ? (
        <div className="card overflow-hidden"><ComplaintTable items={items} lookups={{ categories, departments, officers }} caption="Complaints" /></div>
      ) : (
        <EmptyState icon={SearchX} title="No complaints found" action={(filtered || filter.status) && <Link href={pathname} className="btn-outline">Show all complaints</Link>}>
          {filtered ? "Try fewer filters or a shorter search." : filter.status ? "This queue is empty." : "They appear here as soon as citizens submit them."}
        </EmptyState>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-3">
          {filter.page > 1
            ? <Link className="btn-outline" href={{ pathname, query: filterQuery(filter, { page: Math.min(filter.page - 1, pages) }) }}><ChevronLeft aria-hidden className="size-4" />Previous</Link>
            : <span />}
          <span className="text-[15px] text-muted">Page {filter.page} of {pages}</span>
          {filter.page < pages
            ? <Link className="btn-outline" href={{ pathname, query: filterQuery(filter, { page: filter.page + 1 }) }}>Next<ChevronRight aria-hidden className="size-4" /></Link>
            : <span />}
        </nav>
      )}
    </>
  );
}

export default function ComplaintsPage({ searchParams }: PageProps<"/admin/complaints">) {
  return (
    <>
      <PageTitle title="Complaints" action={<SampleTag />} />
      <div className="mt-3"><Suspense fallback={<ListSkeleton rows={8} />}><Results searchParams={searchParams} /></Suspense></div>
    </>
  );
}
