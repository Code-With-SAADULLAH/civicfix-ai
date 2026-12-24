import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { register } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth-form";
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
    <div className="mx-auto w-full max-w-md px-4 pt-12">
      <h1 className="text-3xl font-bold tracking-tight">Create an account</h1>
      <p className="mt-2 mb-6 text-muted">So we can tell you what happens to your complaint.</p>
      <div className="card p-6">
        <Suspense fallback={<Skeleton className="h-96" />}><RegisterForm searchParams={searchParams} /></Suspense>
      </div>
    </div>
  );
}
