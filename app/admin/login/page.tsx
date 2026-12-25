import type { Metadata } from "next";
import Link from "next/link";
import { adminLogin } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth-form";
import { DemoBanner } from "@/components/demo-banner";
import { DemoEntry } from "@/components/demo-entry";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Staff sign-in", robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <>
      <DemoBanner />
      <main className="grid flex-1 place-items-center bg-navy-950 px-4 py-12">
        <div className="w-full max-w-md">
          <Logo light suffix="Municipal operations" />
          <div className="mt-6 rounded-lg bg-white p-6 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight">Staff sign-in</h1>
            <p className="mt-1.5 mb-6 text-muted">For municipal staff who review, assign and resolve complaints.</p>
            <AuthForm mode="login" action={adminLogin} submitLabel="Sign in" />
            <DemoEntry role="admin" />
          </div>
          <p className="mt-6 text-center text-[#b9c7da]">
            Reporting a problem? <Link href="/login" className="font-semibold text-white underline underline-offset-4">Citizen sign-in</Link>
          </p>
        </div>
      </main>
    </>
  );
}
