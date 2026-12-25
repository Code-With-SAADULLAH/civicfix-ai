import { ClipboardList, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusSteps } from "@/components/status-steps";
import { CategoryIcon, CitizenText, cx, EmptyState, ListSkeleton, PageTitle, StatusBadge } from "@/components/ui";
import { areaName } from "@/lib/city";
import { getCatalog, requireUser, store } from "@/lib/data";
import { isOpen } from "@/lib/domain";
import { formatDate, formatRelative } from "@/lib/format";

export const metadata: Metadata = { title: "My complaints" };

async function History({ searchParams }: Pick<PageProps<"/complaints">, "searchParams">) {
  const user = await requireUser("/complaints");
  const { show } = await searchParams;
  const [all, { category }] = await Promise.all([store.listOwn(user.id), getCatalog()]);
  if (!all.length) {
    return (
      <EmptyState icon={ClipboardList} title="You have not reported anything yet" action={<Link href="/report" className="btn-primary">Report a problem</Link>}>
        Your complaints and their progress will appear here.
      </EmptyState>
    );
  }
  const tabs = [
    { key: undefined, label: "All", rows: all },
    { key: "open", label: "Open", rows: all.filter((c) => isOpen(c.status)) },
    { key: "closed", label: "Finished", rows: all.filter((c) => !isOpen(c.status)) },
  ];
  const active = tabs.find((t) => t.key === show) ?? tabs[0];
  return (
    <>
      <nav aria-label="Filter complaints" className="mb-5 flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <Link
            key={t.label} href={t.key ? `/complaints?show=${t.key}` : "/complaints"} aria-current={t === active ? "page" : undefined}
            className={cx("-mb-px inline-flex min-h-11 items-center border-b-2 px-4 font-semibold", t === active ? "border-teal-700 text-teal-700" : "border-transparent text-muted hover:text-ink")}
          >
            {t.label} <span className="ml-1.5 font-normal opacity-80">{t.rows.length}</span>
          </Link>
        ))}
      </nav>
      {active.rows.length === 0 && <p className="card px-5 py-8 text-center text-muted">Nothing in this list.</p>}
      <ul className="space-y-3">
        {active.rows.map((c) => (
          <li key={c.id}>
            <Link href={`/complaints/${c.id}`} className="card flex gap-4 p-4 hover:border-navy-800 sm:p-5">
              <span className="hidden size-11 shrink-0 place-items-center rounded-lg bg-teal-50 text-navy-800 sm:grid"><CategoryIcon id={c.categoryId} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <span className="text-lg font-semibold"><CitizenText>{c.title}</CitizenText></span>
                  <StatusBadge status={c.status} />
                </span>
                <span className="mt-1.5 block text-[15px] text-muted">{category(c.categoryId)?.name} · {areaName(c.area)} · {c.reference}</span>
                <span className="mt-0.5 block text-sm text-muted">Submitted {formatDate(c.createdAt)}, updated {formatRelative(c.updatedAt)}</span>
                {isOpen(c.status) && <span className="mt-3 block max-w-sm"><StatusSteps compact status={c.status} /></span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function ComplaintsPage({ searchParams }: PageProps<"/complaints">) {
  return (
    <div className="page pt-10">
      <PageTitle title="My complaints" action={<Link href="/report" className="btn-primary"><Plus aria-hidden className="size-4" /> New complaint</Link>} />
      <div className="mt-6"><Suspense fallback={<ListSkeleton />}><History searchParams={searchParams} /></Suspense></div>
    </div>
  );
}
