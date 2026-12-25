import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { SampleTag } from "@/components/demo-banner";
import { ComplaintMap } from "@/components/maps/complaint-map";
import { PageTitle, Skeleton } from "@/components/ui";
import { SelectField } from "@/components/ui/select-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { AREAS, areaName, CITY } from "@/lib/city";
import { filterQuery, parseFilter, STATUS_FILTERS } from "@/lib/complaint-filter";
import { getCatalog, requireAdmin, store } from "@/lib/data";
import { PRIORITIES, PRIORITY_META } from "@/lib/domain";
import { applyFilter } from "@/lib/filter";
import { toMapData } from "@/lib/public-map";

export const metadata: Metadata = { title: "Map" };

async function Results({ searchParams }: Pick<PageProps<"/admin/map">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  // Opening the map without a choice shows the work still to do; "all" asks for everything.
  const filter = parseFilter({ ...params, status: params.status ?? "open" });
  const [all, { categories }] = await Promise.all([store.listAll(null), getCatalog()]);
  const rows = applyFilter(all, filter);
  const { points, hotspots } = await toMapData(rows, (id) => `/admin/complaints/${id}`);
  return (
    <>
      <Form action="/admin/map" key={JSON.stringify(filterQuery(filter))} className="card flex flex-wrap items-end gap-3 p-4">
        <SelectField label="Status" name="status" value={filter.status ?? "all"} options={[["all", "Any status"], ...Object.entries(STATUS_FILTERS)]} />
        <SelectField label="Category" name="category" value={filter.category} all="Any category" options={categories.map((c) => [c.id, c.name])} />
        <SelectField label="Priority" name="priority" value={filter.priority} all="Any priority" options={PRIORITIES.map((p) => [p, PRIORITY_META[p].label])} />
        <SelectField label="Area" name="area" value={filter.area} all={`All of ${CITY.name}`} options={AREAS.map((a) => [a.id, a.name])} />
        <SubmitButton>Apply</SubmitButton>
        {Object.keys(params).length > 0 && <Link href="/admin/map" className="btn-ghost">Clear</Link>}
      </Form>
      <p role="status" className="mt-5 mb-3 text-muted"><strong className="text-ink">{rows.length}</strong> complaint{rows.length === 1 ? "" : "s"} shown</p>
      <ComplaintMap points={points} hotspots={hotspots} list label="Complaints on the map" className="h-[62vh] min-h-96" />
      <h2 className="mt-8 text-lg font-semibold">Hotspots</h2>
      {hotspots.length ? (
        <ol className="card mt-3 divide-y divide-line">
          {hotspots.map((h) => (
            <li key={`${h.lat},${h.lng}`} className="flex gap-5 px-5 py-4">
              <strong className="text-2xl tabular-nums">{h.count}</strong>
              <span className="self-center">{h.label}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-muted">No hotspots {filter.area ? `in ${areaName(filter.area)}` : "for these filters"}. One appears when 5 or more complaints fall within 450 m.</p>
      )}
    </>
  );
}

export default function AdminMapPage({ searchParams }: PageProps<"/admin/map">) {
  return (
    <>
      <PageTitle title={`${CITY.name} map`} action={<SampleTag />} />
      <div className="mt-5"><Suspense fallback={<Skeleton className="h-[70vh]" />}><Results searchParams={searchParams} /></Suspense></div>
    </>
  );
}
