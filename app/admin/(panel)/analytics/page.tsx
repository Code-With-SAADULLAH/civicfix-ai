import { ChartNoAxesColumn } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { Suspense } from "react";
import { Insights } from "@/components/admin/insights";
import { ChartCard, DataTable } from "@/components/charts/chart-card";
import { CountChart, StageChart, TrendChart } from "@/components/charts/charts";
import { EmptyState, PageTitle, Skeleton } from "@/components/ui";
import { SelectField } from "@/components/ui/select-field";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  buildStats, byArea, byCategory, byDepartment, byPriority, isPeriod, PERIODS, ruleInsights, stages, summarize, trend,
} from "@/lib/analytics";
import { AREAS, CITY } from "@/lib/city";
import { hasClaude } from "@/lib/config";
import { getCatalog, requireAdmin } from "@/lib/data";
import { PRIORITY_META } from "@/lib/domain";
import { formatHours, formatPercent } from "@/lib/format";
import { loadPeriod } from "@/lib/period";

export const metadata: Metadata = { title: "Analytics" };

async function Report({ searchParams }: Pick<PageProps<"/admin/analytics">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const period = isPeriod(params.period) ? params.period : "90";
  const area = AREAS.find((a) => a.id === params.area)?.id ?? "";
  const [{ now, rows, history, previous, days }, { categories, departments }] = await Promise.all([loadPeriod(period, area), getCatalog()]);

  const total = summarize(rows, now);
  const before = previous.length ? summarize(previous, now) : null;
  const time = trend(history, days, now);
  const cats = byCategory(rows, categories, now).map((c) => ({ ...c, ...stages(rows.filter((r) => r.categoryId === c.id)) }));
  const areas = byArea(rows, now);
  const priorities = byPriority(rows).map((p) => ({ name: PRIORITY_META[p.priority].label, count: p.count }));
  const tiles = [
    { label: "Received", value: total.received, was: before && String(before.received) },
    { label: "Resolved", value: formatPercent(total.resolutionRate), was: before && formatPercent(before.resolutionRate), hint: "Of complaints received, without those closed" },
    { label: "Handled on time", value: formatPercent(total.onTimeRate), was: before && formatPercent(before.onTimeRate), hint: "Resolved by the target date" },
    { label: "Median time to fix", value: formatHours(total.medianHours), was: before && formatHours(before.medianHours), hint: "Half are fixed faster than this" },
  ];

  return (
    <>
      <Form action="/admin/analytics" key={`${period}|${area}`} className="flex flex-wrap items-end gap-3">
        <SelectField label="Received in" name="period" value={period} options={Object.entries(PERIODS)} />
        <SelectField label="Area" name="area" value={area} all={`All of ${CITY.name}`} options={AREAS.map((a) => [a.id, a.name])} />
        <SubmitButton>Apply</SubmitButton>
      </Form>
      {!rows.length ? (
        <div className="mt-6"><EmptyState icon={ChartNoAxesColumn} title="No complaints in this period">Choose a longer period or another area.</EmptyState></div>
      ) : (
        <div className="mt-6 space-y-6">
          <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {tiles.map((t) => (
              <div key={t.label} className="card p-5">
                <dt className="text-[15px] font-medium text-muted">{t.label}</dt>
                <dd className="mt-1 font-display text-3xl font-bold sm:text-4xl">{t.value}</dd>
                {t.hint && <dd className="mt-1 text-sm text-muted">{t.hint}</dd>}
                {t.was && <dd className="mt-1 text-sm">{t.was} in the previous period</dd>}
              </div>
            ))}
          </dl>
          <Insights key={`${period}|${area}`} period={period} area={area} hasClaude={hasClaude} computed={ruleInsights(buildStats(rows, previous, categories, departments, PERIODS[period], now))} />
          <ChartCard title="Received and resolved" note={time.step === 7 ? "Per week" : "Per day"}
            table={{ head: [time.step === 7 ? "Week from" : "Day", "Received", "Resolved"], rows: time.buckets.map((b) => [b.date, b.received, b.resolved]) }}>
            <TrendChart data={time.buckets} weekly={time.step === 7} />
          </ChartCard>
          <ChartCard title="Categories" note="Where each category’s complaints stand now. Closed ones are listed only in the table."
            table={{
              head: ["Category", "Received", "New", "Active", "Resolved", "Closed", "Overdue", "On time", "Median time"],
              rows: cats.map((c) => [c.name, c.received, c.waiting, c.active, c.resolved, c.closed, c.overdue, formatPercent(c.onTimeRate), formatHours(c.medianHours)]),
            }}>
            <StageChart data={cats.map(({ name, waiting, active, resolved }) => ({ name, waiting, active, resolved }))} />
          </ChartCard>
          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard title="Areas" note="Complaints received"
              table={{ head: ["Area", "Received", "Open", "Resolved"], rows: areas.map((a) => [a.name, a.received, a.open, formatPercent(a.resolutionRate)]) }}>
              <CountChart label="Received" data={areas.map((a) => ({ name: a.name, count: a.received }))} />
            </ChartCard>
            <ChartCard title="Priorities" note="Complaints received" className="self-start">
              <CountChart label="Received" data={priorities} />
            </ChartCard>
          </div>
          <ChartCard title="Department performance">
            <DataTable
              head={["Department", "Received", "Open", "Overdue", "Resolved", "On time", "Median time"]}
              rows={byDepartment(rows, departments, categories, now).map((d) => [d.name, d.received, d.open, d.overdue, formatPercent(d.resolutionRate), formatPercent(d.onTimeRate), formatHours(d.medianHours)])}
            />
          </ChartCard>
        </div>
      )}
    </>
  );
}

export default function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  return (
    <>
      <PageTitle title="Analytics" />
      <div className="mt-6"><Suspense fallback={<div className="space-y-6"><Skeleton className="h-32" /><Skeleton className="h-96" /></div>}><Report searchParams={searchParams} /></Suspense></div>
    </>
  );
}
