import type { ReactNode } from "react";
import { cx } from "@/components/ui";

export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div role="region" aria-label={`Table: ${head.join(", ")}`} tabIndex={0} className="overflow-x-auto">
      <table className="w-full text-left text-[15px]">
        <thead>
          <tr className="border-b border-line text-sm text-muted">
            {head.map((h, i) => <th key={h} scope="col" className={cx("py-2 pr-4 font-medium", i > 0 && "text-right")}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-b border-line last:border-0">
              {row.map((cell, i) =>
                i === 0
                  ? <th key={i} scope="row" className="py-2 pr-4 font-medium">{cell}</th>
                  : <td key={i} className="py-2 pr-4 text-right tabular-nums">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A chart with its explanation and, for anyone who prefers figures, the same data as a table. */
export function ChartCard({ title, note, table, children, className }: {
  title: string; note?: string; table?: { head: string[]; rows: (string | number)[][] }; children: ReactNode; className?: string;
}) {
  return (
    <section className={cx("card min-w-0 p-5 sm:p-6", className)}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      <div className="mt-5">{children}</div>
      {table && (
        <details className="mt-4 border-t border-line pt-3">
          <summary className="min-h-8 text-sm font-semibold text-teal-700">Show as a table</summary>
          <div className="mt-2"><DataTable {...table} /></div>
        </details>
      )}
    </section>
  );
}
