import { ArrowLeft, Copy, ScanSearch } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { setDuplicate } from "@/app/actions/admin";
import { UpdateForm } from "@/components/admin/update-form";
import { ComplaintMap } from "@/components/maps/complaint-map";
import { StatusSteps } from "@/components/status-steps";
import { Timeline } from "@/components/timeline";
import { Alert, CitizenText, ListSkeleton, PriorityLabel, StatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { areaName } from "@/lib/city";
import { getCatalog, getVisibleComplaint, photoSrc, requireAdmin, store } from "@/lib/data";
import { PRIORITY_META, STATUS_META, type Complaint, type Language } from "@/lib/domain";
import { findDuplicates } from "@/lib/duplicates";
import { isOverdue, recentSince } from "@/lib/filter";
import { formatDateTime, formatPercent, formatRelative } from "@/lib/format";

export const metadata: Metadata = { title: "Complaint" };

const LANGUAGES: Record<Language, string> = { en: "English", ur: "Urdu", roman_ur: "Roman Urdu" };
const withSummary = (c: Complaint) => ({ ...c, summaryEn: c.ai?.summaryEn });

async function Detail({ params }: Pick<PageProps<"/admin/complaints/[id]">, "params">) {
  const user = await requireAdmin();
  const c = await getVisibleComplaint(user, (await params).id);
  if (!c) notFound();
  const photo = await photoSrc(c);
  const [events, catalog, officers, citizen, recent, original] = await Promise.all([
    store.listEvents(c.id, true), getCatalog(), store.listOfficers(), store.getCitizen(c.citizenId),
    store.listAll(recentSince(45)), c.duplicateOf ? store.getComplaint(c.duplicateOf) : null,
  ]);
  const { categories, departments, category, department } = catalog;
  const matches = c.duplicateOf
    ? []
    : findDuplicates(withSummary(c), recent.filter((r) => !r.duplicateOf).map(withSummary));
  const ai = c.ai;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <StatusBadge status={c.status} /><PriorityLabel priority={c.priority} />
        <span className="font-semibold text-muted">{c.reference}</span>
      </div>
      <h1 className="mt-3 text-[1.75rem] leading-tight font-bold tracking-tight"><CitizenText>{c.title}</CitizenText></h1>
      <p className="mt-2 text-muted">
        Submitted {formatDateTime(c.createdAt)}.{" "}
        {c.resolvedAt
          ? `Resolved ${formatDateTime(c.resolvedAt)}.`
          : c.status !== "rejected" && <>Target {formatDateTime(c.dueAt)}, <span className={isOverdue(c) ? "font-semibold text-danger" : undefined}>{isOverdue(c) ? "overdue since " : ""}{formatRelative(c.dueAt)}</span>.</>}
      </p>

      {c.status !== "rejected" && <div className="card mt-6 px-2 py-5 sm:px-6"><StatusSteps status={c.status} /></div>}

      {original && (
        <div className="mt-6">
          <Alert tone="info">
            Marked as a duplicate of <Link className="link" href={`/admin/complaints/${original.id}`}>{original.reference}</Link>.
            <form action={setDuplicate.bind(null, c.id, null)} className="mt-2"><SubmitButton className="btn-outline">Not a duplicate</SubmitButton></form>
          </Alert>
        </div>
      )}

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1.7fr_1fr]">
        <section className="card p-6 xl:sticky xl:top-20 xl:order-2">
          <h2 className="mb-4 text-lg font-semibold">Manage complaint</h2>
          <UpdateForm
            current={{ id: c.id, status: c.status, priority: c.priority, categoryId: c.categoryId, departmentId: c.departmentId ?? "", officerId: c.officerId ?? "", updatedAt: c.updatedAt }}
            categories={categories.filter((x) => x.isActive || x.id === c.categoryId).map(({ id, name, departmentId }) => ({ id, name, departmentId }))}
            departments={departments.map(({ id, name }) => ({ id, name }))}
            officers={officers.filter((o) => o.isActive || o.id === c.officerId).map(({ id, name, departmentId }) => ({ id, name, departmentId }))}
          />
        </section>

        <div className="min-w-0 space-y-5">
          {matches.length > 0 && (
            <section className="card border-[#e8c48f] bg-[#fffaf0] p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><Copy aria-hidden className="size-5" />Possible duplicates</h2>
              <p className="mt-1 text-[15px] text-muted">Same category, close by, reported recently and still open.</p>
              <ul className="mt-4 divide-y divide-[#eadfca]">
                {matches.map(({ item, distance, score }) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0">
                    <div className="min-w-0">
                      <Link href={`/admin/complaints/${item.id}`} className="link"><CitizenText>{item.title}</CitizenText></Link>
                      <p className="text-sm text-muted">{item.reference} · {Math.round(distance)} m away · {formatPercent(score)} match · {formatRelative(item.createdAt)}</p>
                    </div>
                    {/* The older report stays the original, whichever one is open. */}
                    {item.createdAt < c.createdAt
                      ? <form action={setDuplicate.bind(null, c.id, item.id)}><SubmitButton className="btn-outline">This one repeats it</SubmitButton></form>
                      : <form action={setDuplicate.bind(null, item.id, c.id)}><SubmitButton className="btn-outline">It repeats this one</SubmitButton></form>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card p-6">
            <h2 className="text-lg font-semibold">Report</h2>
            <p className="mt-3 whitespace-pre-line"><CitizenText className="w-full">{c.description}</CitizenText></p>
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element -- private photo, served per user, must not enter the image cache
              <img src={photo} alt="Photo attached to the complaint" className="mt-5 max-h-[28rem] w-full rounded-lg bg-canvas object-contain" />
            )}
            <h3 className="mt-6 border-t border-line pt-5 font-semibold">Reported by</h3>
            {citizen ? (
              <p className="mt-1 text-[15px]">
                {citizen.fullName} · <a className="link" href={`mailto:${citizen.email}`}>{citizen.email}</a>
                {citizen.phone && <> · <a className="link" href={`tel:${citizen.phone.replace(/[^+\d]/g, "")}`}>{citizen.phone}</a></>}
              </p>
            ) : <p className="mt-1 text-muted">This account no longer exists.</p>}
          </section>

          {ai && (
            <section className="card p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><ScanSearch aria-hidden className="size-5 text-teal-600" />{ai.source === "claude" ? "Claude’s suggestion" : "Keyword suggestion"}</h2>
              <p className="mt-2">{ai.summaryEn}</p>
              <p className="mt-2 text-[15px] text-muted">{ai.reasoning}</p>
              <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4 text-[15px] sm:grid-cols-4">
                {[
                  ["Category", category(ai.categoryId)?.name ?? "Other"],
                  ["Priority", PRIORITY_META[ai.priority].label],
                  ["Confidence", formatPercent(ai.confidence)],
                  ["Language", LANGUAGES[ai.language]],
                ].map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}
              </dl>
              {c.hasImage && (
                <p className="mt-4 text-sm text-muted">
                  {!ai.imageAnalyzed ? "The photo was not analysed." : ai.imageMatchesText === false ? "The photo does not seem to match the description. Check it before sending a crew." : "The photo was analysed together with the text."}
                </p>
              )}
            </section>
          )}

          <section className="card p-6">
            <h2 className="text-lg font-semibold">Location</h2>
            <p className="mt-1 mb-4 text-muted">
              {c.address && <CitizenText>{c.address}</CitizenText>}{!c.address.includes(areaName(c.area)) && `${c.address && ", "}${areaName(c.area)}`} ·{" "}
              <a className="link" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lng}#map=18/${c.lat}/${c.lng}`}>Open in OpenStreetMap</a>
            </p>
            <ComplaintMap legend={false} className="h-72" label="Complaint location" points={[{ id: c.id, lat: c.lat, lng: c.lng, title: c.title, meta: areaName(c.area), status: c.status, statusLabel: STATUS_META[c.status].label, critical: false }]} />
          </section>

          <section className="card p-6">
            <h2 className="mb-5 text-lg font-semibold">History</h2>
            <Timeline staff events={events} names={{
              category: (v) => category(v)?.name ?? v,
              department: (v) => department(v)?.name ?? v,
              officer: (v) => officers.find((o) => o.id === v)?.name,
            }} />
          </section>
        </div>
      </div>
    </>
  );
}

export default function AdminComplaintPage({ params }: PageProps<"/admin/complaints/[id]">) {
  return (
    <>
      <Link href="/admin/complaints" className="mb-4 inline-flex min-h-11 items-center gap-2 font-medium text-teal-700 hover:underline"><ArrowLeft aria-hidden className="size-4" />Complaints</Link>
      <Suspense fallback={<ListSkeleton rows={6} />}><Detail params={params} /></Suspense>
    </>
  );
}
