"use client";

import { Bell, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { logout } from "@/app/actions/auth";
import { cx } from "./ui";
import { SessionForm } from "./ui/session-form";
import { SubmitButton } from "./ui/submit-button";

type Props = { user: { name: string; isAdmin: boolean; unread: number } | null };

export function SiteNav({ user }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Next.js keeps hidden pages mounted, so close the menu when leaving.
  useLayoutEffect(() => () => setOpen(false), [pathname]);

  const links = [
    { href: "/map", label: "City map" },
    { href: "/track", label: "Track a complaint" },
    ...(user ? [{ href: "/complaints", label: "My complaints" }] : []),
    ...(user?.isAdmin ? [{ href: "/admin", label: "Staff dashboard" }] : []),
  ] as const;

  const items = links.map((l) => (
    <Link
      key={l.href}
      href={l.href}
      onNavigate={() => setOpen(false)}
      aria-current={pathname === l.href ? "page" : undefined}
      className={cx(
        "flex min-h-11 items-center rounded-md px-3 text-[15px] font-medium hover:bg-canvas",
        pathname === l.href ? "bg-canvas font-semibold text-teal-700" : "text-ink",
      )}
    >
      {l.label}
    </Link>
  ));

  const bell = user && (
    <Link href="/notifications" aria-label={`Notifications, ${user.unread} unread`} className="relative grid size-11 place-items-center rounded-lg hover:bg-canvas">
      <Bell aria-hidden className="size-5" />
      {user.unread > 0 && (
        <span className="absolute top-1 right-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-xs font-bold text-white">
          {user.unread > 9 ? "9+" : user.unread}
        </span>
      )}
    </Link>
  );

  const account = user ? (
    <SessionForm action={logout} className="flex items-center gap-1">
      <span className="max-w-40 truncate px-2 text-sm text-muted">{user.name}</span>
      <SubmitButton className="btn-ghost">Sign out</SubmitButton>
    </SessionForm>
  ) : (
    <Link href="/login" onNavigate={() => setOpen(false)} className="btn-ghost">Sign in</Link>
  );

  return (
    <>
      <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">{items}</nav>
      <div className="ml-auto hidden items-center gap-1 lg:flex">
        {bell}
        {account}
        <Link href="/report" className="btn-primary ml-2">Report a problem</Link>
      </div>

      <div className="ml-auto flex items-center lg:hidden">
        {bell}
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} className="grid size-11 place-items-center rounded-lg hover:bg-canvas">
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-full border-b border-line bg-white p-4 shadow-lg lg:hidden">
          <nav aria-label="Main" className="flex flex-col">{items}</nav>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            {account}
            <Link href="/report" onNavigate={() => setOpen(false)} className="btn-primary flex-1">Report a problem</Link>
          </div>
        </div>
      )}
    </>
  );
}
