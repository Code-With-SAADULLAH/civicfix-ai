"use client";

import { ChartColumn, ExternalLink, Inbox, LayoutDashboard, Map, Menu, Settings, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { logout } from "@/app/actions/auth";
import { cx } from "@/components/ui";
import { SessionForm } from "@/components/ui/session-form";
import { SubmitButton } from "@/components/ui/submit-button";

const LINKS = [
  ["/admin", "Overview", LayoutDashboard],
  ["/admin/complaints", "Complaints", Inbox],
  ["/admin/map", "Map", Map],
  ["/admin/analytics", "Analytics", ChartColumn],
  ["/admin/settings", "Settings", Settings],
] as const satisfies readonly (readonly [string, string, LucideIcon])[];

export function AdminNav({ name }: { name: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Next.js keeps hidden pages mounted, so close the menu when leaving.
  useLayoutEffect(() => () => setOpen(false), [pathname]);

  return (
    <>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="admin-menu" aria-label={open ? "Close menu" : "Open menu"} className="ml-auto grid size-11 place-items-center rounded-lg text-white hover:bg-white/10 lg:hidden">
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
      </button>
      <div id="admin-menu" className={cx("absolute inset-x-0 top-full z-40 bg-navy-950 p-4 shadow-xl lg:static lg:mt-7 lg:flex lg:flex-1 lg:flex-col lg:p-0 lg:shadow-none", !open && "max-lg:hidden")}>
        <nav aria-label="Admin" className="space-y-1">
          {LINKS.map(([href, label, Icon]) => {
            const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href} onNavigate={() => setOpen(false)} aria-current={active ? "page" : undefined}
                className={cx("flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium", active ? "bg-white/12 text-white shadow-[inset_3px_0_0_var(--color-teal-400)]" : "text-[#b9c7da] hover:bg-white/10 hover:text-white")}>
                <Icon aria-hidden className="size-5" />{label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-6 border-t border-white/15 pt-4 lg:mt-auto">
          <Link href="/" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] text-[#b9c7da] hover:bg-white/10 hover:text-white">
            <ExternalLink aria-hidden className="size-5" />Public site
          </Link>
          <SessionForm action={logout} className="mt-1 flex items-center justify-between gap-2 pl-3">
            <span className="min-w-0 truncate text-sm text-[#b9c7da]">{name}</span>
            <SubmitButton className="btn px-3 text-white hover:bg-white/10">Sign out</SubmitButton>
          </SessionForm>
        </div>
      </div>
    </>
  );
}
