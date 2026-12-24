import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid flex-1 place-items-center px-6 py-24 text-center">
      <div>
        <h1 className="text-3xl font-bold">This page does not exist</h1>
        <p className="mt-2 text-muted">The link may be wrong, or the item may belong to another account.</p>
        <Link href="/" className="btn-primary mt-6">Go to the home page</Link>
      </div>
    </div>
  );
}
