import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { ComplaintRow } from "@/components/admin/complaint-row";
import { EmptyState, ListSkeleton, PageTitle } from "@/components/ui";
import { SelectField } from "@/components/ui/select-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { AREAS } from "@/lib/city";
import { filterQuery, parseFilter, SORTS, STATUS_FILTERS } from "@/lib/complaint-filter";
import { getCatalog, requireAdmin, store } from "@/lib/data";
import { PRIORITIES, PRIORITY_META } from "@/lib/domain";

export const metadata: Metadata = { title: "Complaints" };

const PAGE_SIZE = 20;
const pathname = "/admin/complaints";

async function Results({ searchParams }: Pick<PageProps<"/admin/complaints">, "searchParams">) {
  await requireAdmin();
  const filter = parseFilter(await searchParams);
  const [{ items, total }, { categories, category, department }] = await Promise.all([
    store.search({ ...filter, pageSize: PAGE_SIZE }), getCatalog(),
  ]);
  const query = filterQuery(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Object.keys(query).some((k) => k !== "sort");
  return (
    <>
      <Form action={pathname} key={JSON.stringify(query)} className="card flex flex-wrap items-end gap-3 p-4">
        <div className="w-full lg:w-auto lg:min-w-64 lg:flex-1">
          <label htmlFor="q" className="label">Search</label>
          <input id="q" name="q" type="search" defaultValue={filter.q} placeholder="Reference, words or place" className="input" />
        </div>
        <SelectField label="Status" name="status" value={filter.status} all="Any status" options={Object.entries(STATUS_FILTERS)} />
        <SelectField label="Category" name="category" value={filter.category} all="Any category" options={categories.map((c) => [c.id, c.name])} />
        <SelectField label="Priority" name="priority" value={filter.priority} all="Any priority" options={PRIORITIES.map((p) => [p, PRIORITY_META[p].label])} />
        <SelectField label="Area" name="area" value={filter.area} all="Any area" options={AREAS.map((a) => [a.id, a.name])} />
        <SelectField label="Sort by" name="sort" value={filter.sort} options={Object.entries(SORTS)} />
        <SubmitButton>Apply</SubmitButton>
        {filtered && <Link href={pathname} className="btn-ghost">Clear</Link>}
      </Form>

      <p role="status" className="mt-6 mb-3 text-muted"><strong className="text-ink">{total}</strong> complaint{total === 1 ? "" : "s"}</p>
      {items.length ? (
        <ul className="card divide-y divide-line overflow-hidden">
          {items.map((c) => <ComplaintRow key={c.id} c={c} category={category(c.categoryId)?.name} department={department(c.departmentId)?.name} />)}
        </ul>
      ) : (
        <EmptyState icon={SearchX} title="No complaints found" action={filtered && <Link href={pathname} className="btn-outline">Show all complaints</Link>}>
          {filtered ? "Try fewer filters or a shorter search." : "They appear here as soon as citizens submit them."}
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
      <PageTitle title="Complaints" />
      <div className="mt-6"><Suspense fallback={<ListSkeleton rows={8} />}><Results searchParams={searchParams} /></Suspense></div>
    </>
  );
}
