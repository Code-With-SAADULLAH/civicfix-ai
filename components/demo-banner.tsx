import { isDemoMode, isPublicDemo } from "@/lib/config";

/** Shown on every page while the app runs without Supabase, so sample data is never mistaken for real. */
export function DemoBanner() {
  if (!isDemoMode) return null;
  return (
    <p className="bg-lime-soft px-4 py-2 text-center text-sm font-medium text-brand-950">
      Demo mode: the complaints shown are invented samples, not real municipal data.
      {isPublicDemo && " Other visitors can see what you submit, so do not enter real personal details."}
    </p>
  );
}
