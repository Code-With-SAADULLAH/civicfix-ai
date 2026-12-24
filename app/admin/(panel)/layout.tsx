import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";
import { DemoBanner } from "@/components/demo-banner";
import { Logo } from "@/components/logo";
import { requireAdmin } from "@/lib/data";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · CivicFix admin" },
  robots: { index: false },
};

async function Nav() {
  return <AdminNav name={(await requireAdmin()).fullName} />;
}

/** Layouts do not run again on every navigation, so each page also calls requireAdmin itself. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <DemoBanner />
      <div className="flex flex-1 flex-col admin-panel lg:flex-row">
        <header className="sticky top-0 z-30 flex items-center bg-brand-950 px-4 py-2.5 lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:items-stretch lg:px-4 lg:py-6">
          <Logo href="/admin" light suffix="Admin" />
          <Suspense><Nav /></Suspense>
        </header>
        <main id="main" className="min-w-0 flex-1 px-4 py-8 sm:px-8"><div className="mx-auto max-w-6xl">{children}</div></main>
      </div>
    </>
  );
}
