"use client";

import { Eye, EyeOff } from "lucide-react";
import { useActionState, useId, useState } from "react";
import type { AuthState } from "@/app/actions/auth";
import { Alert } from "./ui";
import { openFresh } from "./ui/session-form";
import { SubmitButton } from "./ui/submit-button";

type Field = { name: "fullName" | "email" | "phone" | "password"; label: string; type?: string; autoComplete: string; hint?: string; optional?: boolean };

const FIELDS: Record<string, Field> = {
  fullName: { name: "fullName", label: "Full name", autoComplete: "name" },
  email: { name: "email", label: "Email", type: "email", autoComplete: "email" },
  phone: { name: "phone", label: "Phone", type: "tel", autoComplete: "tel", optional: true, hint: "Staff may call if they cannot find the place." },
};

export function AuthForm({ mode, action, next, submitLabel }: {
  mode: "register" | "login"; action: (s: AuthState, f: FormData) => Promise<AuthState>; next?: string; submitLabel: string;
}) {
  const [state, formAction] = useActionState(async (previous: AuthState, form: FormData) => {
    const result = await action(previous, form);
    if (result.goTo) await openFresh(result.goTo);
    return result;
  }, {});
  const [visible, setVisible] = useState(false);
  const id = useId();
  const fields = mode === "register" ? [FIELDS.fullName, FIELDS.email, FIELDS.phone] : [FIELDS.email];
  const passwordError = state.fields?.password;

  if (state.notice) return <Alert tone="success">{state.notice}</Alert>;
  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.error && <Alert>{state.error}</Alert>}
      {next && <input type="hidden" name="next" value={next} />}
      {fields.map((f) => {
        const error = state.fields?.[f.name];
        return (
          <div key={f.name}>
            <label htmlFor={`${id}-${f.name}`} className="label">
              {f.label} {f.optional && <span className="font-normal text-muted">(optional)</span>}
            </label>
            <input
              id={`${id}-${f.name}`} name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} className="input"
              defaultValue={state.values?.[f.name as "email"] ?? ""} aria-invalid={Boolean(error)} aria-describedby={`${id}-${f.name}-d`}
            />
            <p id={`${id}-${f.name}-d`} className={error ? "mt-1.5 text-sm font-medium text-[#9b2415]" : "hint empty:hidden"}>{error ?? f.hint}</p>
          </div>
        );
      })}
      <div>
        <label htmlFor={`${id}-password`} className="label">Password</label>
        <div className="relative">
          <input
            id={`${id}-password`} name="password" type={visible ? "text" : "password"} className="input pr-12"
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            aria-invalid={Boolean(passwordError)} aria-describedby={`${id}-password-d`}
          />
          <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink">
            {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
          </button>
        </div>
        <p id={`${id}-password-d`} className={passwordError ? "mt-1.5 text-sm font-medium text-[#9b2415]" : "hint empty:hidden"}>
          {passwordError ?? (mode === "register" ? "At least 8 characters." : null)}
        </p>
      </div>
      <SubmitButton className="btn-primary w-full">{submitLabel}</SubmitButton>
    </form>
  );
}
