import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { login } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth-form";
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
    <div className="mx-auto w-full max-w-md px-4 pt-12">
      <h1 className="text-3xl font-bold tracking-tight">Sign in</h1>
      <p className="mt-2 mb-6 text-muted">See your complaints and report new problems.</p>
      <div className="card p-6">
        <Suspense fallback={<Skeleton className="h-64" />}><LoginForm searchParams={searchParams} /></Suspense>
        <DemoEntry role="citizen" />
      </div>
    </div>
  );
}
