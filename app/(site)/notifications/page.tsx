import { BellOff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { markNotificationsRead } from "@/app/actions/complaints";
import { CitizenText, cx, EmptyState, ListSkeleton } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireUser, store } from "@/lib/data";
import { formatRelative } from "@/lib/format";

export const metadata: Metadata = { title: "Notifications" };

async function Inbox() {
  const user = await requireUser("/notifications");
  const items = await store.listNotifications(user.id);
  if (!items.length) {
    return <EmptyState icon={BellOff} title="Nothing yet">When the status of one of your complaints changes, you will see it here.</EmptyState>;
  }
  return (
    <>
      {items.some((n) => !n.readAt) && (
        <form action={markNotificationsRead} className="mb-4"><SubmitButton className="btn-outline">Mark all as read</SubmitButton></form>
      )}
      <ul className="card divide-y divide-line overflow-hidden">
        {items.map((n) => (
          <li key={n.id} className={cx(!n.readAt && "border-l-4 border-teal-600 bg-teal-50/60")}>
            <Link href={n.complaintId ? `/complaints/${n.complaintId}` : "/complaints"} className="block px-5 py-4 hover:bg-teal-100/50">
              <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className={n.readAt ? "font-medium" : "font-bold"}>
                  {!n.readAt && <span className="sr-only">Unread: </span>}{n.title}
                </span>
                <time dateTime={n.createdAt} className="text-sm text-muted">{formatRelative(n.createdAt)}</time>
              </span>
              <span className="mt-0.5 block text-[15px] text-muted"><CitizenText>{n.body}</CitizenText></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function NotificationsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-10 sm:px-6">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Notifications</h1>
      <Suspense fallback={<ListSkeleton />}><Inbox /></Suspense>
    </div>
  );
}
