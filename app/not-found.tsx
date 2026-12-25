import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main id="main" className="grid flex-1 place-items-center px-6 py-24 text-center">
      <div className="flex flex-col items-center">
        <div className="mb-8"><Logo /></div>
        <h1 className="text-3xl font-bold">This page does not exist</h1>
        <p className="mt-2 text-muted">The link may be wrong, or the item may belong to another account.</p>
        <Link href="/" className="btn-primary mt-6">Go to the home page</Link>
      </div>
    </main>
  );
}
