import { STATUS_META, PRIORITY_META, type ComplaintEvent, type Priority, type Status } from "@/lib/domain";
import { formatDateTime } from "@/lib/format";
import { CitizenText, cx } from "./ui";

type Names = { category: (id: string) => string; department: (id: string) => string; officer?: (id: string) => string | undefined };

function describe(e: ComplaintEvent, names: Names) {
  switch (e.type) {
    case "created":
      return "Complaint submitted";
    case "status":
      return `Status changed to ${STATUS_META[e.toValue as Status]?.label ?? e.toValue}`;
    case "priority":
      return `Priority changed to ${PRIORITY_META[e.toValue as Priority]?.label ?? e.toValue}`;
    case "category":
      return `Category changed to ${names.category(e.toValue ?? "")}`;
    case "assignment": {
      if (!e.toValue) return "Assignment removed";
      const [department, officer] = e.toValue.split(":");
      const crew = officer && names.officer?.(officer);
      return `Assigned to ${names.department(department)}${crew ? `, ${crew}` : ""}`;
    }
    case "duplicate":
      return e.toValue ? "Marked as a duplicate" : "No longer marked as a duplicate";
    case "note":
      return e.isPublic ? "Message to the citizen" : "Internal note";
  }
}

/** `staff` adds who made each change and flags internal entries. */
export function Timeline({ events, names, staff = false }: { events: ComplaintEvent[]; names: Names; staff?: boolean }) {
  return (
    <ol className="space-y-5">
      {[...events].reverse().map((e, i) => (
        <li key={e.id} className="relative pl-7">
          <span aria-hidden className={cx("absolute top-1.5 left-0 size-3 rounded-full border-2", i === 0 ? "border-brand-700 bg-brand-700" : "border-[#a9b8b2] bg-white")} />
          {i < events.length - 1 && <span aria-hidden className="absolute top-5 bottom-[-1.15rem] left-[5px] w-0.5 bg-line" />}
          <p className="font-semibold">{describe(e, names)}</p>
          {e.note && (
            <p className={cx("mt-1.5 rounded-lg px-3 py-2 text-[15px] whitespace-pre-line", e.isPublic ? "bg-brand-50" : "bg-[#fff7df]")}>
              <CitizenText>{e.note}</CitizenText>
            </p>
          )}
          <p className="mt-0.5 text-sm text-muted">
            <time dateTime={e.createdAt}>{formatDateTime(e.createdAt)}</time>
            {staff && ` · ${e.actorName}${e.isPublic ? "" : " · staff only"}`}
          </p>
        </li>
      ))}
    </ol>
  );
}
