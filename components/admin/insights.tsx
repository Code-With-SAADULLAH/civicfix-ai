"use client";

import { LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { generateInsights } from "@/app/actions/admin";
import { Alert } from "@/components/ui";
import type { Insight } from "@/lib/analytics";

/** Starts with insights computed from the figures; Claude can write its own from the same figures. */
export function Insights({ computed, period, area, hasClaude }: { computed: Insight[]; period: string; area: string; hasClaude: boolean }) {
  const [written, setWritten] = useState<Insight[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ask = () => start(async () => {
    setError(null);
    const result = await generateInsights(period, area);
    if (result.insights) setWritten(result.insights);
    else setError(result.error ?? "Try again in a moment.");
  });
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Insights</h2>
          <p className="mt-1 text-sm text-muted">
            {written ? "Written by Claude from the figures on this page. Check them before acting." : "Computed from the figures on this page."}
            {!hasClaude && " Written insights from Claude are available once an API key is added."}
          </p>
        </div>
        {hasClaude && (
          <button type="button" onClick={ask} disabled={pending} aria-busy={pending} className="btn-outline">
            {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}{written ? "Ask Claude again" : "Ask Claude"}
          </button>
        )}
      </div>
      {error && <div className="mt-4"><Alert>{error}</Alert></div>}
      <ul className="mt-5 grid gap-x-8 gap-y-6 md:grid-cols-2">
        {(written ?? computed).map((i) => (
          <li key={i.title}>
            <h3 className="font-semibold">{i.title}</h3>
            <p className="mt-1 text-[15px] text-muted">{i.detail}</p>
            <p className="mt-1.5 text-[15px] font-medium text-navy-800">{i.action}</p>
          </li>
        ))}
      </ul>
      {!(written ?? computed).length && <p className="text-muted">Nothing stands out in this period.</p>}
    </section>
  );
}
