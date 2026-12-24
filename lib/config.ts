import "server-only";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = (
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)?.trim();

export const supabaseConfig = url && key ? { url, key } : null;

/** Demo mode keeps data in a local file. It is on whenever Supabase is not configured. */
export const isDemoMode = !supabaseConfig;

/** A demo on the open internet: any visitor can enter the admin panel, so personal details stay hidden there. */
export const isPublicDemo = isDemoMode && process.env.DEMO_MODE === "true";

/** Claude is used when a key is present; otherwise the built-in keyword engine answers. */
export const hasClaude = Boolean(process.env.ANTHROPIC_API_KEY?.trim());

/**
 * Demo mode lets any visitor in as the demo administrator, so a hosted deployment must
 * ask for it by name. A forgotten Supabase key should fail loudly, not open the dashboard.
 */
export function assertConfigured() {
  if (isDemoMode && process.env.VERCEL && process.env.DEMO_MODE !== "true") {
    throw new Error(
      "CivicFix is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, or set DEMO_MODE=true to host the public demo.",
    );
  }
}
