import { Check } from "lucide-react";
import type { ReactNode } from "react";

/** Sign-in and registration: the form, next to what the account is for. */
export function AuthShell({ title, intro, points, children }: { title: string; intro: string; points: string[]; children: ReactNode }) {
  return (
    <div className="page grid gap-10 pt-10 lg:grid-cols-[1fr_27rem] lg:gap-16 lg:pt-16">
      <div className="lg:pt-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-lg text-lg text-muted">{intro}</p>
        <ul className="mt-8 hidden space-y-4 lg:block">
          {points.map((p) => (
            <li key={p} className="flex gap-3">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-teal-100 text-teal-700"><Check aria-hidden className="size-3.5" strokeWidth={3} /></span>
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className="card w-full max-w-md self-start p-6 max-lg:mx-auto sm:p-8">{children}</div>
    </div>
  );
}
