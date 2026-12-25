import { Check } from "lucide-react";
import { STATUS_META, type Status } from "@/lib/domain";
import { cx } from "./ui";

const STEPS = ["submitted", "in_review", "assigned", "in_progress", "resolved"] as const satisfies readonly Status[];

/** Where a complaint stands on its way to being fixed. Closed complaints have left this path, so nothing is drawn. */
export function StatusSteps({ status, compact = false }: { status: Status; compact?: boolean }) {
  const current = STEPS.findIndex((s) => s === status);
  if (current < 0) return null;
  if (compact) {
    return (
      <span aria-hidden className="grid grid-cols-5 gap-1">
        {STEPS.map((s, i) => <span key={s} className={cx("h-1.5 rounded-full", i <= current ? "bg-teal-600" : "bg-line")} />)}
      </span>
    );
  }
  return (
    <ol aria-label="Progress" className="isolate grid grid-cols-5">
      {STEPS.map((s, i) => {
        const done = i < current || status === "resolved";
        return (
          <li key={s} aria-current={i === current ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
            {i > 0 && <span aria-hidden className={cx("absolute top-3 right-1/2 left-[-50%] h-0.5", i <= current ? "bg-teal-600" : "bg-line")} />}
            <span aria-hidden className={cx("relative z-10 grid size-6 place-items-center rounded-full border-2", done ? "border-teal-600 bg-teal-600 text-white" : i === current ? "border-teal-600 bg-white" : "border-line bg-white")}>
              {done ? <Check className="size-3.5" strokeWidth={3} /> : i === current && <span className="size-2.5 rounded-full bg-teal-600" />}
            </span>
            <span className={cx("px-0.5 text-xs leading-tight sm:text-sm", i === current ? "font-semibold" : "text-muted")}>{STATUS_META[s].label}</span>
          </li>
        );
      })}
    </ol>
  );
}
