import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ComplaintMap } from "@/components/maps/complaint-map";
import { StatusSteps } from "@/components/status-steps";
import { Timeline } from "@/components/timeline";
import { Alert, CitizenText, ListSkeleton, StatusBadge } from "@/components/ui";
import { areaName } from "@/lib/city";
import { getCatalog, getVisibleComplaint, photoSrc, requireUser, store } from "@/lib/data";
import { isOpen, STATUS_META } from "@/lib/domain";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Complaint" };

async function Detail({ params, searchParams }: PageProps<"/complaints/[id]">) {
  const [{ id }, { submitted }] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/complaints/${id}`);
  const c = await getVisibleComplaint(user, id);
  if (!c) notFound();
  const photo = await photoSrc(c);
  const [events, { category, department }] = await Promise.all([store.listEvents(c.id, false), getCatalog()]);
  return (
    <>
      {submitted && (
        <div className="mb-6">
          <Alert tone="success">
            <strong>Complaint submitted.</strong> Your reference is <strong>{c.reference}</strong>. We will notify you here whenever its status changes.
          </Alert>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3"><StatusBadge status={c.status} /><span className="font-semibold text-muted">{c.reference}</span></div>
      <h1 className="mt-3 text-3xl font-bold tracking-tight"><CitizenText>{c.title}</CitizenText></h1>
      <p className="mt-2 text-lg text-muted">{STATUS_META[c.status].citizen}</p>
      {c.status !== "rejected" && <div className="card mt-6 px-2 py-6 sm:px-6"><StatusSteps status={c.status} /></div>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="text-lg font-semibold">What you reported</h2>
            <p className="mt-3 whitespace-pre-line"><CitizenText className="w-full">{c.description}</CitizenText></p>
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element -- private photo, served per user, must not enter the image cache
              <img src={photo} alt="Photo attached to the complaint" className="mt-5 max-h-[28rem] w-full rounded-lg bg-canvas object-contain" />
            )}
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 text-[15px] sm:grid-cols-3">
              {[
                ["Category", category(c.categoryId)?.name],
                ["Department", department(c.departmentId)?.name ?? "Not assigned yet"],
                ["Submitted", formatDate(c.createdAt)],
                c.resolvedAt ? ["Resolved", formatDate(c.resolvedAt)] : isOpen(c.status) ? ["Target date", formatDate(c.dueAt)] : ["Closed", formatDate(c.updatedAt)],
              ].map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl>
          </section>
          <section className="card p-6">
            <h2 className="text-lg font-semibold">Location</h2>
            <p className="mt-1 mb-4 text-muted">{c.address ? <CitizenText>{c.address}</CitizenText> : areaName(c.area)}</p>
            <ComplaintMap legend={false} className="h-64" label="Complaint location" points={[{ id: c.id, lat: c.lat, lng: c.lng, title: c.title, meta: areaName(c.area), status: c.status, statusLabel: STATUS_META[c.status].label, critical: false }]} />
          </section>
        </div>
        <section className="card self-start p-6">
          <h2 className="mb-5 text-lg font-semibold">Updates</h2>
          <Timeline events={events} names={{ category: (v) => category(v)?.name ?? v, department: (v) => department(v)?.name ?? v }} />
        </section>
      </div>
    </>
  );
}

export default function ComplaintPage(props: PageProps<"/complaints/[id]">) {
  return (
    <div className="page pt-8">
      <Link href="/complaints" className="mb-6 inline-flex min-h-11 items-center gap-2 font-medium text-teal-700 hover:underline"><ArrowLeft aria-hidden className="size-4" /> My complaints</Link>
      <Suspense fallback={<ListSkeleton rows={4} />}><Detail {...props} /></Suspense>
    </div>
  );
}
