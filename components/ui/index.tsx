import {
  CheckCircle2, CircleDashed, CircleDot, CircleSlash, Construction, Droplets, Eye, Lightbulb,
  Store, Trash2, Trees, Waves, Wrench, CircleHelp, ChevronDown, Equal, ChevronUp, ChevronsUp,
  TriangleAlert, type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { isUrduScript } from "@/lib/ai/language";
import { PRIORITY_META, STATUS_META, type Priority, type Status } from "@/lib/domain";

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  roads: Construction, waste: Trash2, water: Droplets, drainage: Waves,
  lighting: Lightbulb, parks: Trees, encroachment: Store,
};
export function CategoryIcon({ id, className = "size-5" }: { id: string; className?: string }) {
  const Icon = CATEGORY_ICONS[id] ?? CircleHelp;
  return <Icon aria-hidden className={className} />;
}

const STATUS_STYLE: Record<Status, [LucideIcon, string]> = {
  submitted: [CircleDashed, "bg-[#fdf2df] text-[#7f4700]"],
  in_review: [Eye, "bg-[#fdf2df] text-[#7f4700]"],
  assigned: [CircleDot, "bg-[#e8f0fc] text-[#1c4b94]"],
  in_progress: [Wrench, "bg-[#e8f0fc] text-[#1c4b94]"],
  resolved: [CheckCircle2, "bg-[#dff4ef] text-[#0a5a4c]"],
  rejected: [CircleSlash, "bg-[#e9edf2] text-[#435066]"],
};
export function StatusBadge({ status }: { status: Status }) {
  const [Icon, style] = STATUS_STYLE[status];
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-semibold whitespace-nowrap", style)}>
      <Icon aria-hidden className="size-3.5" />
      {STATUS_META[status].label}
    </span>
  );
}

const PRIORITY_STYLE: Record<Priority, [LucideIcon, string]> = {
  low: [ChevronDown, "text-muted"],
  medium: [Equal, "text-ink"],
  high: [ChevronUp, "text-[#96500a]"],
  critical: [ChevronsUp, "text-danger"],
};
export function PriorityLabel({ priority }: { priority: Priority }) {
  const [Icon, style] = PRIORITY_STYLE[priority];
  return (
    <span className={cx("inline-flex items-center gap-1 text-sm font-semibold whitespace-nowrap", style)}>
      <Icon aria-hidden className="size-4" strokeWidth={2.75} />
      {PRIORITY_META[priority].label}
    </span>
  );
}

/** Text a citizen wrote. Urdu script is set right to left in Nastaliq. */
export function CitizenText({ children, className }: { children: string; className?: string }) {
  return isUrduScript(children) ? (
    <span lang="ur" dir="rtl" className={cx("urdu inline-block", className)}>{children}</span>
  ) : (
    <span className={className}>{children}</span>
  );
}

export function PageTitle({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-muted">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <Icon aria-hidden className="size-9 text-teal-600" strokeWidth={1.5} />
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      {children && <p className="mt-1.5 max-w-md text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "info" | "success"; children: ReactNode }) {
  const style = {
    error: "border-[#f0b9b1] bg-[#fdf0ee] text-[#7d1d12]",
    info: "border-[#bcd4f3] bg-[#eef5fe] text-[#143f73]",
    success: "border-[#a9dcd3] bg-teal-50 text-[#0a4f47]",
  }[tone];
  const Icon = tone === "success" ? CheckCircle2 : TriangleAlert;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("flex gap-3 rounded-lg border px-4 py-3 text-[15px]", style)}>
      <Icon aria-hidden className="mt-0.5 size-4.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cx("animate-pulse rounded-lg bg-[#e2e8ef]", className)} />
);

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-20" />)}
    </div>
  );
}
