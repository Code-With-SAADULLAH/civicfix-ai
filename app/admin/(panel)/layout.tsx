import { Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";
import { DemoBanner } from "@/components/demo-banner";
import { Logo } from "@/components/logo";
import { CITY } from "@/lib/city";
import { requireAdmin } from "@/lib/data";

export const metadata: Metadata = {
  title: { default: "Operations", template: "%s | CivicFix Operations" },
  robots: { index: false },
};

async function Nav() {
  return <AdminNav name={(await requireAdmin()).fullName} />;
}

/** Layouts do not run again on every navigation, so each page also calls requireAdmin itself. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <DemoBanner />
      <div className="flex flex-1 flex-col admin-panel lg:flex-row">
        <header className="sticky top-0 z-30 flex items-center bg-navy-950 px-4 py-2.5 lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:items-stretch lg:px-3 lg:pt-5 lg:pb-14">
          <div className="lg:px-2"><Logo href="/admin" light suffix="Municipal operations" /></div>
          <Suspense><Nav /></Suspense>
        </header>
        <div className="min-w-0 flex-1">
          <section aria-label="Search" className="sticky top-0 z-20 hidden border-b border-line bg-white lg:block">
            <div className="mx-auto flex h-15 max-w-[92rem] items-center justify-between gap-6 px-8">
              <Form action="/admin/complaints" role="search" className="relative w-full max-w-md">
                <Search aria-hidden className="absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-muted" />
                <input name="q" type="search" aria-label="Find a complaint" placeholder="Find a complaint by reference, words or place" className="input min-h-10 pl-10 text-[15px]" />
              </Form>
              <p className="text-[15px] whitespace-nowrap text-muted">{CITY.name}, Pakistan</p>
            </div>
          </section>
          <main id="main" className="px-4 py-6 sm:px-8"><div className="mx-auto max-w-[88rem]">{children}</div></main>
        </div>
      </div>
    </>
  );
}
