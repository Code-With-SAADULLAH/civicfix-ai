import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { register } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { Skeleton } from "@/components/ui";
import { safePath } from "@/lib/safe-path";

export const metadata: Metadata = { title: "Create an account" };

async function RegisterForm({ searchParams }: Pick<PageProps<"/register">, "searchParams">) {
  const next = safePath((await searchParams).next, "");
  return (
    <>
      <AuthForm mode="register" action={register} next={next} submitLabel="Create account" />
      <p className="mt-5 text-center text-[15px] text-muted">
        Already registered? <Link className="link" href={next ? { pathname: "/login", query: { next } } : "/login"}>Sign in</Link>
      </p>
    </>
  );
}

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <AuthShell
      title="Create an account"
      intro="An account lets us tell you what happens to your complaint."
      points={[
        "Report in English, Urdu or Roman Urdu",
        "Follow each complaint from review to repair",
        "Your name and contact details never appear on the public map",
      ]}
    >
      <Suspense fallback={<Skeleton className="h-96" />}><RegisterForm searchParams={searchParams} /></Suspense>
    </AuthShell>
  );
}
