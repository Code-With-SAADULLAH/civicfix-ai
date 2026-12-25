import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { headers } from "next/headers";
import { Suspense } from "react";
import { StatusSteps } from "@/components/status-steps";
import { CitizenText, EmptyState, PageTitle, Skeleton, StatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { areaName } from "@/lib/city";
import { getCatalog, store } from "@/lib/data";
import { isOpen, STATUS_META, UserError } from "@/lib/domain";
import { formatDate, formatDateTime } from "@/lib/format";
import { rateLimit } from "@/lib/rate-limit";
import { normalizeReference } from "@/lib/reference";

export const metadata: Metadata = { title: "Track a complaint" };

async function lookUp(reference: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  rateLimit(`track:${ip}`, 60, 10 * 60_000, "Too many searches. Wait a few minutes and try again.");
  return store.track(reference);
}

async function Result({ searchParams }: Pick<PageProps<"/track">, "searchParams">) {
  const { ref } = await searchParams;
  const typed = typeof ref === "string" ? ref.slice(0, 40).trim() : "";
  const reference = typed && normalizeReference(typed);
  const { category, department } = await getCatalog();
  let found = null;
  let problem = null;
  if (reference) {
    try {
      found = await lookUp(reference);
    } catch (error) {
      if (!(error instanceof UserError)) throw error;
      problem = error.message;
    }
  }
  return (
    <>
      <Form action="/track" className="mt-6 flex max-w-xl gap-2">
        <label htmlFor="track-ref" className="sr-only">Reference number</label>
        <input key={typed} id="track-ref" name="ref" required defaultValue={typed} placeholder="CFX-7K3M9QA" autoComplete="off" className="input uppercase placeholder:normal-case" />
        <SubmitButton>Track</SubmitButton>
      </Form>

      {reference && !found && (
        <div className="mt-8" role="status">
          <EmptyState icon={SearchX} title={problem ?? `No complaint found for ${reference}`}>
            {!problem && "Check the reference in your complaint page or notification. It is CFX- followed by seven letters and numbers."}
          </EmptyState>
        </div>
      )}

      {found && (
        <article className="card mt-8 max-w-4xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold text-muted">{found.reference}</p>
            <StatusBadge status={found.status} />
          </div>
          <h2 className="mt-3 text-2xl font-bold"><CitizenText>{found.title}</CitizenText></h2>
          <p className="mt-2 text-muted">{STATUS_META[found.status].citizen}</p>
          <div className="mt-7 empty:hidden"><StatusSteps status={found.status} /></div>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 text-[15px] sm:grid-cols-3">
            {[
              ["Category", category(found.categoryId)?.name],
              ["Area", areaName(found.area)],
              ["Submitted", formatDate(found.createdAt)],
              isOpen(found.status) ? ["Target date", formatDate(found.dueAt)] : ["Last update", formatDate(found.updatedAt)],
              ["Department", department(found.departmentId)?.name ?? "Not assigned yet"],
            ].map(([k, v]) => (
              <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>
            ))}
          </dl>
          <h3 className="mt-6 border-t border-line pt-5 font-semibold">Status history</h3>
          <ol className="mt-3 space-y-2">
            {[...found.history].reverse().map((h) => (
              <li key={h.at} className="flex flex-wrap justify-between gap-x-4 text-[15px]">
                <span className="font-medium">{STATUS_META[h.status].label}</span>
                <time dateTime={h.at} className="text-muted">{formatDateTime(h.at)}</time>
              </li>
            ))}
          </ol>
        </article>
      )}
    </>
  );
}

export default function TrackPage({ searchParams }: PageProps<"/track">) {
  return (
    <div className="page pt-10">
      <PageTitle title="Track a complaint">
        Enter the reference number you received. You do not need an account.
      </PageTitle>
      <Suspense fallback={<Skeleton className="mt-6 h-11 max-w-xl" />}><Result searchParams={searchParams} /></Suspense>
    </div>
  );
}
