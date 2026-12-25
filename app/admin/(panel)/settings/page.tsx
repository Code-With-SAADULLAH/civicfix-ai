import type { Metadata } from "next";
import { Suspense } from "react";
import { setOfficerActive } from "@/app/actions/admin";
import { CategoryForm, CrewForm } from "@/components/admin/settings-forms";
import { cx, ListSkeleton, PageTitle } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { hasClaude, isDemoMode } from "@/lib/config";
import { getCatalog, requireAdmin, store } from "@/lib/data";

export const metadata: Metadata = { title: "Settings" };

async function Settings() {
  await requireAdmin();
  const [{ categories, departments, department }, officers] = await Promise.all([getCatalog(), store.listOfficers()]);
  const crews = [...officers].sort((a, b) => a.departmentId.localeCompare(b.departmentId) || a.name.localeCompare(b.name));
  return (
    <div className="space-y-6">
      <section className="card">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-lg font-semibold">Categories</h2>
          <p className="mt-1 text-sm text-muted">A changed target applies to new complaints only. Categories not in use are hidden from the report form.</p>
        </div>
        <div className="divide-y divide-line">
          {categories.map((c) => <CategoryForm key={c.id} category={c} departments={departments} />)}
        </div>
      </section>

      <section className="card">
        <h2 className="border-b border-line px-5 py-4 text-lg font-semibold">Crews</h2>
        <ul className="divide-y divide-line">
          {crews.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <span className={cx(!o.isActive && "text-muted")}>
                <strong className="font-semibold">{o.name}</strong> · {department(o.departmentId)?.name}{!o.isActive && " · not in use"}
              </span>
              <form action={setOfficerActive.bind(null, o.id, !o.isActive)}>
                <SubmitButton className="btn-outline" aria-label={`${o.isActive ? "Stop using" : "Use"} ${o.name}`}>{o.isActive ? "Stop using" : "Use again"}</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
        <CrewForm departments={departments} />
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-semibold">Connections</h2>
        <dl className="mt-3 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">Data</dt><dd className="font-medium">{isDemoMode ? "Demo mode: sample data in a local file" : "Supabase"}</dd></div>
          <div><dt className="text-sm text-muted">Category and priority suggestions</dt><dd className="font-medium">{hasClaude ? "Claude reads text and photos" : "Keyword rules only: photos are not analysed"}</dd></div>
        </dl>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageTitle title="Settings" />
      <div className="mt-6"><Suspense fallback={<ListSkeleton rows={8} />}><Settings /></Suspense></div>
    </>
  );
}
