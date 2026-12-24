"use client";

import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

/** Submit button that shows progress while its form's action runs. */
export function SubmitButton({ children, className = "btn-primary", ...props }: ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} {...props} disabled={pending || props.disabled} aria-busy={pending}>
      {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
