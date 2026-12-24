import { enterDemoAs } from "@/app/actions/auth";
import { isDemoMode } from "@/lib/config";
import { SessionForm } from "./ui/session-form";
import { SubmitButton } from "./ui/submit-button";

/** One-click sign-in for presentations. Rendered only in demo mode; the action refuses otherwise. */
export function DemoEntry({ role }: { role: "citizen" | "admin" }) {
  if (!isDemoMode) return null;
  return (
    <SessionForm action={enterDemoAs.bind(null, role)} className="mt-6 border-t border-line pt-6">
      <p className="text-sm text-muted">Just looking around? The demo needs no password.</p>
      <SubmitButton className="btn-outline mt-3 w-full">
        Continue as demo {role === "admin" ? "administrator" : "citizen"}
      </SubmitButton>
    </SessionForm>
  );
}
