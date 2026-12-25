import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { login } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { DemoEntry } from "@/components/demo-entry";
import { Skeleton } from "@/components/ui";
import { safePath } from "@/lib/safe-path";

export const metadata: Metadata = { title: "Sign in" };

async function LoginForm({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const next = safePath((await searchParams).next, "");
  return (
    <>
      <AuthForm mode="login" action={login} next={next} submitLabel="Sign in" />
      <p className="mt-5 text-center text-[15px] text-muted">
        New here? <Link className="link" href={next ? { pathname: "/register", query: { next } } : "/register"}>Create an account</Link>
      </p>
    </>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell
      title="Sign in"
      intro="See your complaints and report new problems."
      points={[
        "Every complaint you sent, with its status and history",
        "A notification whenever something changes",
        "Your details stay between you and municipal staff",
      ]}
    >
      <Suspense fallback={<Skeleton className="h-64" />}><LoginForm searchParams={searchParams} /></Suspense>
      <DemoEntry role="citizen" />
    </AuthShell>
  );
}
