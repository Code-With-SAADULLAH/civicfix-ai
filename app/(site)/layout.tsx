import Link from "next/link";
import { Suspense } from "react";
import { DemoBanner } from "@/components/demo-banner";
import { Logo } from "@/components/logo";
import { SiteNav } from "@/components/site-nav";
import { CITY } from "@/lib/city";
import { getViewer, store } from "@/lib/data";

async function Nav() {
  const user = await getViewer();
  return (
    <SiteNav
      user={user && { name: user.fullName, isAdmin: user.role === "admin", unread: await store.countUnread(user.id) }}
    />
  );
}

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="page flex h-16 items-center gap-6">
          <Logo />
          <Suspense><Nav /></Suspense>
        </div>
      </header>
      <main id="main" className="flex-1">{children}</main>
      <footer className="mt-20 bg-brand-950 text-[#c5d8d1]">
        <div className="page grid gap-10 py-12 sm:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Logo light />
            <p className="mt-3 max-w-sm text-[15px]">
              Civic complaints for {CITY.name}, sorted by AI and handled by people.
            </p>
          </div>
          <nav aria-label="Citizens" className="space-y-2.5 text-[15px]">
            <h2 className="font-semibold text-white">Citizens</h2>
            <Link href="/report" className="block hover:text-white hover:underline">Report a problem</Link>
            <Link href="/track" className="block hover:text-white hover:underline">Track a complaint</Link>
            <Link href="/map" className="block hover:text-white hover:underline">City map</Link>
          </nav>
          <nav aria-label="Municipality" className="space-y-2.5 text-[15px]">
            <h2 className="font-semibold text-white">Municipality</h2>
            <Link href="/admin/login" className="block hover:text-white hover:underline">Staff sign-in</Link>
          </nav>
        </div>
        <div className="border-t border-white/10">
          <div className="page flex flex-col gap-3 py-6 text-sm md:flex-row md:items-center md:justify-between md:gap-8">
            <p><span className="font-semibold text-white">CivicFix AI 2.0</span> <span aria-hidden>|</span> Developed by <span className="font-semibold text-white">Saad Ullah</span></p>
            <p>Not an official government service. In an emergency, call <a href="tel:1122" className="font-semibold whitespace-nowrap text-white underline underline-offset-4">Rescue 1122</a>.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
