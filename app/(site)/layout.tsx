import Link from "next/link";
import { Suspense } from "react";
import { DemoBanner } from "@/components/demo-banner";
import { Logo } from "@/components/logo";
import { SiteNav } from "@/components/site-nav";
import { BRAND } from "@/lib/brand";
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
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="page flex h-16 items-center gap-6">
          <Logo />
          <Suspense><Nav /></Suspense>
        </div>
      </header>
      <main id="main" className="flex-1 pb-16">{children}</main>
      <footer className="bg-navy-950 text-[#b9c7da]">
        <div className="page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div className="sm:max-lg:col-span-2">
            <Logo light />
            <p className="mt-4 font-medium text-white">{BRAND.tagline}</p>
            <p className="mt-1.5 text-[15px]">{BRAND.category} for {CITY.name}, Pakistan</p>
          </div>
          <nav aria-label="Citizens" className="text-[15px]">
            <h2 className="mb-1.5 font-semibold text-white">Citizens</h2>
            {([["/report", "Report a problem"], ["/track", "Track a complaint"], ["/map", "City map"], ["/complaints", "My complaints"]] as const).map(([href, label]) => (
              <Link key={href} href={href} className="flex min-h-9 items-center hover:text-white hover:underline">{label}</Link>
            ))}
          </nav>
          <nav aria-label="Municipal staff" className="text-[15px]">
            <h2 className="mb-1.5 font-semibold text-white">Municipal staff</h2>
            <Link href="/admin/login" className="flex min-h-9 items-center hover:text-white hover:underline">Staff sign-in</Link>
          </nav>
        </div>
        <div className="border-t border-white/15">
          <div className="page flex flex-col gap-2 py-6 text-sm md:flex-row md:items-center md:justify-between md:gap-8">
            <p><span className="font-semibold text-white">{BRAND.name}</span> <span aria-hidden>|</span> Developed by <span className="font-semibold text-white">{BRAND.developer}</span></p>
            <p>Not an official government service. In an emergency, call <a href="tel:1122" className="font-semibold whitespace-nowrap text-white underline underline-offset-4">Rescue 1122</a>.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
