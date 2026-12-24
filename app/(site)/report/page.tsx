import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportForm } from "@/components/report-form";
import { PageTitle, Skeleton } from "@/components/ui";
import { hasClaude } from "@/lib/config";
import { getCatalog, requireUser } from "@/lib/data";

export const metadata: Metadata = { title: "Report a problem" };

async function FormLoader() {
  await requireUser("/report");
  const { categories } = await getCatalog();
  return (
    <ReportForm
      readsPhotos={hasClaude}
      categories={categories.filter((c) => c.isActive).map(({ id, name, nameUr }) => ({ id, name, nameUr }))}
    />
  );
}

export default function ReportPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-10 sm:px-6">
      <PageTitle title="Report a problem">Write in English, Urdu or Roman Urdu. It takes about two minutes.</PageTitle>
      <Suspense fallback={<Skeleton className="mt-8 h-[40rem]" />}><FormLoader /></Suspense>
    </div>
  );
}
