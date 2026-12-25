import { Info } from "lucide-react";
import { isDemoMode, isPublicDemo } from "@/lib/config";

/** Shown on every page while the app runs without Supabase, so sample data is never mistaken for real. */
export function DemoBanner() {
  if (!isDemoMode) return null;
  return (
    <aside aria-label="Demo mode" className="border-b border-[#f0dcb4] bg-[#fdf5e4] px-4 py-2 text-center text-sm text-[#5f3a05]">
      <Info aria-hidden className="mr-1.5 -mt-0.5 inline size-4" />
      <strong className="font-semibold">Demo mode:</strong> Complaints shown are sample data, not official municipal records. Please do
      not submit real personal information.{isPublicDemo && " Other visitors can see what you submit."}
    </aside>
  );
}

/** Marks figures and lists that come from the invented sample data. */
export function SampleTag() {
  if (!isDemoMode) return null;
  return <span className="inline-flex items-center rounded border border-[#e9cf9b] bg-[#fdf5e4] px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-[#6b4206]">Sample data</span>;
}
