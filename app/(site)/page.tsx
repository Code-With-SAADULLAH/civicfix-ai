import { ArrowRight, Bell, Camera, Languages, MapPin, ScanSearch, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { ComplaintMap } from "@/components/maps/complaint-map";
import { CategoryIcon, Skeleton } from "@/components/ui";
import { CITY } from "@/lib/city";
import { getCatalog, store } from "@/lib/data";
import { isOpen } from "@/lib/domain";
import { recentOrOpen, toMapData } from "@/lib/public-map";

async function HeroMap() {
  const [rows, { categories }] = await Promise.all([store.listPublic(), getCatalog()]);
  const recent = recentOrOpen(rows);
  const { points } = await toMapData(recent);
  const open = rows.filter((c) => isOpen(c.status)).length;
  const resolved = rows.filter((c) => c.status === "resolved").length;
  return (
    <div className="rounded-2xl bg-white p-3 text-ink">
      <ComplaintMap points={points} label={`Recent complaints in ${CITY.name}`} className="h-72 sm:h-96" />
      <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line px-2 pt-3 pb-1">
        {[["Open now", open], ["Resolved", resolved], ["Categories", categories.filter((c) => c.isActive).length]].map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="font-display text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

async function Categories() {
  const { categories, department } = await getCatalog();
  return (
    <ul className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
      {categories.filter((c) => c.isActive).map((c) => (
        <li key={c.id} className="flex flex-col bg-white p-5">
          <CategoryIcon id={c.id} className="size-7 text-brand-700" />
          <h3 className="mt-4 text-lg font-semibold">{c.name}</h3>
          <p lang="ur" dir="rtl" className="urdu text-left text-[15px] text-muted">{c.nameUr}</p>
          <p className="mt-auto pt-2 text-sm text-muted">{department(c.departmentId)?.name}</p>
        </li>
      ))}
    </ul>
  );
}

const STEPS = [
  { icon: Camera, title: "Show and describe it", body: "Add a photo and a few words in English, Urdu or Roman Urdu. Whatever is easiest." },
  { icon: ScanSearch, title: "AI sorts it", body: "It suggests a category and urgency, and checks whether a neighbour has already reported the same thing. You confirm." },
  { icon: MapPin, title: "The right team gets it", body: "Staff review the complaint, assign a crew and set the work against a target date." },
  { icon: Bell, title: "You see every step", body: "Each change of status reaches your notifications, and anyone with the reference number can check progress." },
];

export default function Home() {
  return (
    <>
      <section className="bg-brand-900 text-white">
        <div className="page grid items-center gap-10 py-12 lg:grid-cols-[1fr_1.05fr] lg:py-16">
          <div>
            <h1 className="text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl">
              Report a city problem. Follow it until it is fixed.
            </h1>
            <p lang="ur" dir="rtl" className="urdu mt-3 text-left text-xl text-lime-soft">
              شہر کا مسئلہ بتائیں، حل ہونے تک باخبر رہیں
            </p>
            <p className="mt-4 max-w-lg text-lg text-[#cfe2db]">
              Potholes, garbage, broken lights, open manholes: tell {CITY.name}&apos;s municipal teams in two minutes, in
              the language you speak.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/report" className="btn-accent px-5 text-base">
                Report a problem <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link href="/map" className="btn border border-white/35 text-white hover:bg-white/10">See the city map</Link>
            </div>
            <Form action="/track" className="mt-8 max-w-md border-t border-white/15 pt-6">
              <label htmlFor="home-ref" className="mb-2 block text-sm font-semibold">Already reported something?</label>
              <div className="flex gap-2">
                <input id="home-ref" name="ref" required placeholder="CFX-7K3M9QA" autoComplete="off" className="input uppercase placeholder:normal-case" />
                <button className="btn bg-lime-soft text-brand-950 hover:bg-white"><Search aria-hidden className="size-4" /> Track</button>
              </div>
            </Form>
          </div>
          <Suspense fallback={<Skeleton className="h-[30rem] rounded-2xl bg-brand-800" />}><HeroMap /></Suspense>
        </div>
      </section>

      <section className="page py-16">
        <h2 className="text-3xl font-bold tracking-tight">From your street to the right crew</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="border-t-2 border-brand-900 pt-5">
              <Icon aria-hidden className="size-6 text-brand-700" />
              <h3 className="mt-3 text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-[15px] text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="page pb-16">
        <h2 className="text-3xl font-bold tracking-tight">What you can report</h2>
        <div className="mt-8">
          <Suspense fallback={<Skeleton className="h-80" />}><Categories /></Suspense>
        </div>
      </section>

      <section className="bg-lime-soft">
        <div className="page grid gap-8 py-14 lg:grid-cols-2">
          <div>
            <Languages aria-hidden className="size-7 text-brand-800" />
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-brand-950">Write it the way you would say it</h2>
            <p className="mt-3 max-w-lg text-lg text-[#2d4a42]">
              CivicFix reads all three ways people in {CITY.name} write, so nobody has to translate a complaint before sending it.
            </p>
          </div>
          <div className="space-y-3 text-lg text-brand-950">
            <p className="rounded-lg bg-white px-5 py-3">The street light outside our gate has been off for two weeks.</p>
            <p lang="ur" dir="rtl" className="urdu rounded-lg bg-white px-5 py-2">ہمارے گیٹ کے باہر کی اسٹریٹ لائٹ دو ہفتوں سے بند ہے۔</p>
            <p className="rounded-lg bg-white px-5 py-3">Hamare gate ke bahar ki street light do hafton se band hai.</p>
          </div>
        </div>
      </section>

      <section className="page pt-16">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight">Public progress, private people</h2>
          <p className="mt-3 text-lg text-muted">
            The city map shows what was reported, where, and whether it is fixed. Your name, contact details, photo and full
            description are visible only to you and municipal staff.
          </p>
          <Link href="/register" className="btn-primary mt-6">Create a free account</Link>
        </div>
      </section>
    </>
  );
}
