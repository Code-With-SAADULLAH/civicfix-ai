import { CircleCheckBig, Flame, Siren, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ComplaintTable } from "@/components/admin/complaint-table";
import { ChartCard } from "@/components/charts/chart-card";
import { TrendChart } from "@/components/charts/charts";
import { SampleTag } from "@/components/demo-banner";
import { cx, EmptyState, PageTitle, Skeleton } from "@/components/ui";
import { byDepartment, byStatus, findHotspots, summarize, trend } from "@/lib/analytics";
import { areaName } from "@/lib/city";
import { getCatalog, requireAdmin, store } from "@/lib/data";
import { isOpen, PRIORITY_META, STATUS_META } from "@/lib/domain";
import { isOverdue } from "@/lib/filter";
import { formatPercent } from "@/lib/format";

export const metadata: Metadata = { title: "Overview" };

const pathname = "/admin/complaints";
const STAGE_BAR = { submitted: "bg-open", in_review: "bg-open", assigned: "bg-active", in_progress: "bg-active", resolved: "bg-done", rejected: "bg-line" };

async function Dashboard() {
  await requireAdmin();
  const [all, { categories, departments, category }, officers] = await Promise.all([store.listAll(null), getCatalog(), store.listOfficers()]);
  const totals = summarize(all);
  const month = trend(all, 30);
  const lookups = { categories, departments, officers };
  const stages = byStatus(all).filter((s) => s.status !== "rejected");
  const alerts = [
    { label: "Overdue", value: totals.overdue, note: "Past the target date", icon: TriangleAlert, query: { status: "overdue", sort: "due" } },
    { label: "Critical", value: totals.criticalOpen, note: "Open, immediate danger", icon: Siren, query: { status: "open", priority: "critical" } },
  ];
  // Danger first, then whatever has been late the longest.
  const urgent = all
    .filter((c) => isOpen(c.status) && !c.duplicateOf && (c.priority === "critical" || isOverdue(c)))
    .sort((a, b) =>
      Number(b.priority === "critical") - Number(a.priority === "critical") ||
      a.dueAt.localeCompare(b.dueAt) || PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank)
    .slice(0, 6);
  const newest = [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const workload = byDepartment(all, departments, categories).filter((d) => d.open > 0).sort((a, b) => b.open - a.open);
  const most = Math.max(1, ...workload.map((d) => d.open));
  const hotspots = findHotspots(all.filter((c) => isOpen(c.status))).slice(0, 4);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[2.4fr_1fr]">
        <section aria-label="Complaints by stage" className="card overflow-hidden">
          <ul className="grid h-full grid-cols-2 gap-px bg-line sm:grid-cols-5">
            {stages.map((s) => (
              <li key={s.status} className="bg-white last:max-sm:col-span-2">
                <Link href={{ pathname, query: { status: s.status } }} className="flex h-full flex-col p-4 -outline-offset-4 hover:bg-canvas">
                  <span aria-hidden className={cx("mb-3 h-1 w-8 rounded-full", STAGE_BAR[s.status])} />
                  <span className="text-3xl font-bold tracking-tight tabular-nums">{s.count}</span>
                  <span className="mt-0.5 text-[15px] text-muted">{s.status === "submitted" ? "New" : STATUS_META[s.status].label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <ul className="grid grid-cols-2 gap-5">
          {alerts.map(({ label, value, note, icon: Icon, query }) => (
            <li key={label}>
              <Link href={{ pathname, query }} className={cx("card flex h-full flex-col p-4 hover:border-navy-800", value > 0 && "border-[#efc0ba] bg-[#fef6f5]")}>
                <span className={cx("flex items-center gap-2 font-semibold", value > 0 && "text-danger")}><Icon aria-hidden className="size-4.5" />{label}</span>
                <span className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{value}</span>
                <span className="mt-0.5 text-sm text-muted">{note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[2.4fr_1fr]">
        <section className="card min-w-0 overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
            <h2 className="text-lg font-semibold">Needs attention</h2>
            <Link href={{ pathname, query: { status: "overdue", sort: "due" } }} className="link inline-flex min-h-8 items-center text-[15px]">All overdue</Link>
          </div>
          {urgent.length
            ? <ComplaintTable compact items={urgent} lookups={lookups} caption="Critical and overdue complaints" />
            : <div className="p-5"><EmptyState icon={CircleCheckBig} title="Nothing urgent">No complaint is critical or past its target date.</EmptyState></div>}
        </section>
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="text-lg font-semibold">Open work by department</h2>
            {workload.length ? (
              <ul className="mt-4 space-y-3.5">
                {workload.map((d) => (
                  <li key={d.id}>
                    <p className="flex justify-between gap-3 text-[15px]">
                      <span>{d.name}</span>
                      <span className="whitespace-nowrap"><strong className="tabular-nums">{d.open}</strong>{d.overdue > 0 && <span className="text-danger">, {d.overdue} overdue</span>}</span>
                    </p>
                    <span aria-hidden className="mt-1.5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-canvas">
                      <span className="rounded-full bg-danger" style={{ width: `${(d.overdue / most) * 100}%` }} />
                      <span className="rounded-full bg-active" style={{ width: `${((d.open - d.overdue) / most) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-muted">No open work.</p>}
          </section>
          <section className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Hotspots</h2>
              <Link href="/admin/map" className="link inline-flex min-h-8 items-center text-[15px]">Map</Link>
            </div>
            {hotspots.length ? (
              <ul className="mt-2 divide-y divide-line">
                {hotspots.map((h) => (
                  <li key={`${h.lat},${h.lng}`} className="flex items-center gap-3 py-2.5 text-[15px]">
                    <Flame aria-hidden className="size-4.5 shrink-0 text-danger" />
                    <span className="min-w-0 flex-1">{areaName(h.area)}<span className="block text-sm text-muted">Mostly {category(h.topCategory)?.name.toLowerCase() ?? "other"}</span></span>
                    <span className="whitespace-nowrap"><strong className="tabular-nums">{h.open}</strong> open</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-muted">No open complaints cluster in one place.</p>}
          </section>
        </div>
      </div>

      <ChartCard
        title="Last 30 days"
        note={`${formatPercent(totals.resolutionRate)} of all actionable complaints so far have been resolved.`}
        table={{ head: ["Day", "Received", "Resolved"], rows: month.buckets.map((b) => [b.date, b.received, b.resolved]) }}
      >
        <TrendChart data={month.buckets} weekly={false} />
      </ChartCard>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-lg font-semibold">Newest complaints</h2>
          <Link href={pathname} className="link inline-flex min-h-8 items-center text-[15px]">See all</Link>
        </div>
        {newest.length
          ? <ComplaintTable items={newest} lookups={lookups} caption="Newest complaints" />
          : <p className="px-5 py-8 text-muted">No complaints yet. They appear here as soon as citizens submit them.</p>}
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <>
      <PageTitle title="Operations overview" action={<SampleTag />} />
      <div className="mt-5">
        <Suspense fallback={<div className="space-y-5"><Skeleton className="h-28" /><Skeleton className="h-96" /></div>}><Dashboard /></Suspense>
      </div>
    </>
  );
}
