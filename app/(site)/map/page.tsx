import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { SampleTag } from "@/components/demo-banner";
import { ComplaintMap } from "@/components/maps/complaint-map";
import { PageTitle, Skeleton } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { AREAS, areaName, CITY } from "@/lib/city";
import { getCatalog, getPublicComplaints } from "@/lib/data";
import { isOpen } from "@/lib/domain";
import { toMapData } from "@/lib/public-map";

export const metadata: Metadata = { title: "City map" };

async function Results({ searchParams }: Pick<PageProps<"/map">, "searchParams">) {
  const params = await searchParams;
  const pick = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "");
  const [category, area, status] = [pick("category"), pick("area"), pick("status")];
  const [all, { categories }] = await Promise.all([getPublicComplaints(), getCatalog()]);
  const rows = all.filter(
    (c) =>
      (!category || c.categoryId === category) &&
      (!area || c.area === area) &&
      (!status || (status === "open" ? isOpen(c.status) : c.status === "resolved")),
  );
  const { points, hotspots } = await toMapData(rows);
  return (
    <>
      <Form action="/map" key={`${category}|${area}|${status}`} className="card mt-6 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-44 flex-1 sm:flex-none">
          <label htmlFor="m-category" className="label">Category</label>
          <select id="m-category" name="category" defaultValue={category} className="input">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="min-w-44 flex-1 sm:flex-none">
          <label htmlFor="m-area" className="label">Area</label>
          <select id="m-area" name="area" defaultValue={area} className="input">
            <option value="">All of {CITY.name}</option>
            {AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="min-w-36 flex-1 sm:flex-none">
          <label htmlFor="m-status" className="label">Status</label>
          <select id="m-status" name="status" defaultValue={status} className="input">
            <option value="">Open and resolved</option>
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
        <SubmitButton>Apply</SubmitButton>
        {(category || area || status) && <Link href="/map" className="btn-ghost">Clear</Link>}
      </Form>
      <p role="status" className="mt-5 mb-3 text-muted">
        <strong className="text-ink">{rows.length}</strong> complaint{rows.length === 1 ? "" : "s"}
        {area && ` in ${areaName(area)}`}
        {hotspots.length > 0 && `, with ${hotspots.length} hotspot${hotspots.length === 1 ? "" : "s"} where reports cluster`}
      </p>
      <ComplaintMap points={points} hotspots={hotspots} list label="Complaints across the city" className="h-[62vh] min-h-96" />
    </>
  );
}

export default function MapPage({ searchParams }: PageProps<"/map">) {
  return (
    <div className="page pt-10">
      <PageTitle title={<span className="flex flex-wrap items-center gap-3">{CITY.name} city map <SampleTag /></span>}>
        What people have reported, and what has been fixed. Personal details are never shown here.
      </PageTitle>
      <Suspense fallback={<Skeleton className="mt-6 h-[70vh]" />}><Results searchParams={searchParams} /></Suspense>
    </div>
  );
}
