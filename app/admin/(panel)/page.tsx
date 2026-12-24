import { CircleCheckBig } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ComplaintRow } from "@/components/admin/complaint-row";
import { ChartCard } from "@/components/charts/chart-card";
import { TrendChart } from "@/components/charts/charts";
import { EmptyState, PageTitle, Skeleton } from "@/components/ui";
import { summarize, trend } from "@/lib/analytics";
import { getCatalog, requireAdmin, store } from "@/lib/data";
import { isOpen, PRIORITY_META } from "@/lib/domain";
import { isOverdue } from "@/lib/filter";
import { formatPercent } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

async function Dashboard() {
  await requireAdmin();
  const [all, { category, department }] = await Promise.all([store.listAll(null), getCatalog()]);
  const totals = summarize(all);
  const month = trend(all, 30);
  const tiles = [
    { label: "Open", value: totals.open, note: `of ${totals.received} received`, query: { status: "open" } },
    { label: "New", value: all.filter((c) => c.status === "submitted").length, note: "Not reviewed yet", query: { status: "submitted" } },
    { label: "Overdue", value: totals.overdue, note: "Past the target date", query: { status: "overdue", sort: "due" } },
    { label: "Critical and open", value: totals.criticalOpen, note: "Immediate danger", query: { status: "open", priority: "critical" } },
  ];
  // Danger first, then whatever has been late the longest.
  const urgent = all
    .filter((c) => isOpen(c.status) && !c.duplicateOf && (c.priority === "critical" || isOverdue(c)))
    .sort((a, b) =>
      Number(b.priority === "critical") - Number(a.priority === "critical") ||
      a.dueAt.localeCompare(b.dueAt) || PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank)
    .slice(0, 6);
  const newest = [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  return (
    <div className="space-y-6">
      <ul className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label}>
            <Link href={{ pathname: "/admin/complaints", query: t.query }} className="card block h-full p-5 hover:border-brand-700">
              <span className="text-[15px] font-medium text-muted">{t.label}</span>
              <span className="mt-1 block font-display text-4xl font-bold">{t.value}</span>
              <span className="mt-1 block text-sm text-muted">{t.note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-5 py-4 text-lg font-semibold">Needs attention</h2>
        {urgent.length ? (
          <ul className="divide-y divide-line">
            {urgent.map((c) => <ComplaintRow key={c.id} c={c} category={category(c.categoryId)?.name} department={department(c.departmentId)?.name} />)}
          </ul>
        ) : (
          <EmptyState icon={CircleCheckBig} title="Nothing urgent">No complaint is critical or past its target date.</EmptyState>
        )}
      </section>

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
          <Link href="/admin/complaints" className="link inline-flex min-h-8 items-center">See all</Link>
        </div>
        <ul className="divide-y divide-line">
          {newest.map((c) => <ComplaintRow key={c.id} c={c} category={category(c.categoryId)?.name} department={department(c.departmentId)?.name} />)}
        </ul>
        {!newest.length && <p className="px-5 py-8 text-muted">No complaints yet. They appear here as soon as citizens submit them.</p>}
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <>
      <PageTitle title="Dashboard" />
      <div className="mt-6">
        <Suspense fallback={<div className="space-y-6"><Skeleton className="h-32" /><Skeleton className="h-96" /></div>}><Dashboard /></Suspense>
      </div>
    </>
  );
}
