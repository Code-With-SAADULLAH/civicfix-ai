"use client";

import { useEffect } from "react";
import { Logo } from "@/components/logo";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main id="main" className="grid flex-1 place-items-center px-6 py-24 text-center">
      <div role="alert" className="flex flex-col items-center">
        <div className="mb-8"><Logo /></div>
        <h1 className="text-3xl font-bold">This page could not load</h1>
        <p className="mt-2 max-w-md text-muted">The problem is on our side. Your saved complaints are not affected.</p>
        <button type="button" onClick={() => retry()} className="btn-primary mt-6">Try again</button>
      </div>
    </main>
  );
}
