import {
  ArrowRight, Bell, ChartColumn, Check, ClipboardCheck, Copy, FilePenLine, Languages, Lock, MapPinned, Search, UsersRound, Wrench,
} from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { SampleTag } from "@/components/demo-banner";
import { ComplaintMap } from "@/components/maps/complaint-map";
import { CategoryIcon, CitizenText, Skeleton, StatusBadge } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { areaName, CITY } from "@/lib/city";
import { getCatalog, getPublicComplaints } from "@/lib/data";
import { isOpen } from "@/lib/domain";
import { formatPercent, formatRelative } from "@/lib/format";
import { recentOrOpen, toMapData } from "@/lib/public-map";

async function HeroMap() {
  const { points, hotspots } = await toMapData(recentOrOpen(await getPublicComplaints()));
  return (
    <div className="overflow-hidden rounded-lg bg-white text-ink">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="font-semibold">{CITY.name}: reported problems</h2>
        <SampleTag />
      </div>
      <ComplaintMap points={points} hotspots={hotspots.slice(0, 3)} legend={false} label={`Recent complaints in ${CITY.name}`} className="h-72 sm:h-[25rem]" />
      <div className="flex items-center justify-between gap-3 px-4 py-2">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {[["bg-open", "New"], ["bg-active", "Being fixed"], ["bg-done", "Resolved"]].map(([color, label]) => (
            <li key={label} className="flex items-center gap-1.5"><span aria-hidden className={`size-2.5 rounded-full ${color}`} />{label}</li>
          ))}
        </ul>
        <Link href="/map" className="link inline-flex min-h-9 shrink-0 items-center text-sm">Open the full map</Link>
      </div>
    </div>
  );
}

async function Statistics() {
  const rows = await getPublicComplaints();
  const resolved = rows.filter((c) => c.status === "resolved").length;
  const actionable = rows.filter((c) => c.status !== "rejected").length;
  const figures = [
    ["Problems reported", rows.length],
    ["Being worked on", rows.filter((c) => isOpen(c.status)).length],
    ["Resolved", resolved],
    ["Resolution rate", formatPercent(actionable ? resolved / actionable : null)],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
      {figures.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse border-l-2 border-teal-600 pl-4">
          <dt className="text-[15px] text-muted">{label}</dt>
          <dd className="text-3xl font-bold tracking-tight tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function Categories() {
  const { categories, department } = await getCatalog();
  return (
    <ul className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
      {categories.filter((c) => c.isActive).map((c) => (
        <li key={c.id} className="bg-white">
          <Link href={{ pathname: "/map", query: { category: c.id } }} className="group flex h-full gap-4 p-5 -outline-offset-4 hover:bg-canvas">
            <span className="grid size-11 shrink-0 place-items-center rounded-md bg-teal-50 text-teal-700"><CategoryIcon id={c.id} className="size-6" /></span>
            <span className="min-w-0">
              <span className="block font-semibold group-hover:underline">{c.name}</span>
              <span lang="ur" dir="rtl" className="urdu mt-1 mb-1.5 block text-left text-sm leading-8 text-muted">{c.nameUr}</span>
              <span className="block text-sm text-muted">{department(c.departmentId)?.name}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function LatestReports() {
  const [rows, { category }] = await Promise.all([getPublicComplaints(), getCatalog()]);
  const latest = [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  return (
    <ul className="divide-y divide-line">
      {latest.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
          <span className="min-w-0 flex-1 basis-60">
            <span className="block font-medium"><CitizenText>{c.title}</CitizenText></span>
            <span className="block text-sm text-muted">{category(c.categoryId)?.name ?? "Other"} · {areaName(c.area)} · {formatRelative(c.createdAt)}</span>
          </span>
          <StatusBadge status={c.status} />
        </li>
      ))}
    </ul>
  );
}

const STEPS = [
  { icon: FilePenLine, title: "Report", body: "Describe the problem in English, Urdu or Roman Urdu, add a photo and drop a pin on the map." },
  { icon: ClipboardCheck, title: "Review", body: "A category and priority are suggested automatically. You check them, and staff make the final decision." },
  { icon: Wrench, title: "Repair", body: "The complaint goes to the right department and crew, with a target date for the work." },
  { icon: Bell, title: "Resolve", body: "You are notified at every change, and anyone with the reference number can check progress." },
];

const CITIZEN_FEATURES = [
  { icon: Languages, title: "Write in your own language", body: "English, اردو and Roman Urdu are all understood. No translation needed." },
  { icon: Copy, title: "See what is already reported", body: "You are told if a neighbour has reported the same problem close by." },
  { icon: Search, title: "Track without an account", body: "Every complaint gets a reference number that shows its status and history." },
];
const STAFF_FEATURES = [
  { icon: UsersRound, title: "Queues that match the work", body: "New, under review, assigned, in progress and overdue complaints, each one click away." },
  { icon: MapPinned, title: "Hotspots on the map", body: "Clusters of reports stand out, so one crew can deal with a whole street." },
  { icon: ChartColumn, title: "Figures for planning", body: "Trends, resolution rates and target times by category, area and department." },
];

function Features({ title, items }: { title: string; items: typeof CITIZEN_FEATURES }) {
  return (
    <div>
      <h3 className="border-b border-line pb-3 text-lg font-semibold">{title}</h3>
      <ul className="mt-5 space-y-6">
        {items.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-4">
            <Icon aria-hidden className="mt-0.5 size-6 shrink-0 text-teal-700" />
            <div>
              <h4 className="font-semibold">{title}</h4>
              <p className="mt-1 text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const heading = "text-2xl font-bold tracking-tight sm:text-3xl";

export default function Home() {
  return (
    <>
      <section className="bg-navy-950 text-white">
        <div className="page grid items-center gap-10 py-12 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:py-16">
          <div>
            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight sm:text-5xl">
              Report a City Problem. Track It Until It&apos;s Resolved.
            </h1>
            <p className="mt-5 text-xl font-medium text-teal-200">{BRAND.tagline}</p>
            <p className="mt-4 max-w-lg text-lg text-[#c3cfdf]">
              Tell {CITY.name}&apos;s municipal teams about potholes, garbage, broken street lights and open manholes in about
              two minutes, then follow the repair.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/report" className="btn-accent min-h-12 px-5 text-base">
                Report a Problem <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link href="/track" className="btn min-h-12 border border-white/40 px-5 text-base text-white hover:bg-white/10">Track a Complaint</Link>
            </div>
            <p lang="ur" dir="rtl" className="urdu mt-7 text-left text-lg text-[#c3cfdf]">شہر کا مسئلہ بتائیں، حل ہونے تک باخبر رہیں</p>
          </div>
          <Suspense fallback={<Skeleton className="h-[31rem] bg-navy-800" />}><HeroMap /></Suspense>
        </div>
      </section>

      <section aria-label="Track a complaint" className="border-b border-line bg-white">
        <Form action="/track" className="page flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <label htmlFor="home-ref" className="font-semibold">Already reported something? Enter your reference number.</label>
          <div className="flex gap-2 sm:w-96">
            <input id="home-ref" name="ref" required placeholder="CFX-7K3M9QA" autoComplete="off" className="input uppercase placeholder:normal-case" />
            <button className="btn-outline"><Search aria-hidden className="size-4" /> Track</button>
          </div>
        </Form>
      </section>

      <section className="page py-16">
        <h2 className={heading}>What you can report</h2>
        <p className="mt-2 text-muted">Choose a category to see its reports on the map.</p>
        <div className="mt-7"><Suspense fallback={<Skeleton className="h-80" />}><Categories /></Suspense></div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="page py-16">
          <h2 className={heading}>How it works</h2>
          <ol className="mt-9 grid gap-9 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <li key={title}>
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-full bg-navy-900 text-white"><Icon aria-hidden className="size-5" /></span>
                  {i < STEPS.length - 1 && <span aria-hidden className="hidden h-px flex-1 bg-line lg:block" />}
                </div>
                <h3 className="mt-4 text-lg font-semibold">{i + 1}. {title}</h3>
                <p className="mt-1.5 text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="page py-16">
        <h2 className={heading}>One platform for both sides of the counter</h2>
        <div className="mt-9 grid gap-12 lg:grid-cols-2 lg:gap-16">
          <Features title="For citizens" items={CITIZEN_FEATURES} />
          <Features title="For municipal teams" items={STAFF_FEATURES} />
        </div>
      </section>

      <section className="-mb-16 border-t border-line bg-white">
        <div className="page py-16">
          <div className="flex flex-wrap items-center gap-3"><h2 className={heading}>Open to everyone</h2><SampleTag /></div>
          <p className="mt-2 max-w-2xl text-muted">Anyone can see what has been reported and what has been fixed, without seeing who reported it.</p>
          <div className="mt-9"><Suspense fallback={<Skeleton className="h-20" />}><Statistics /></Suspense></div>
          <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <h3 className="font-semibold">Latest reports</h3>
                <Link href="/map" className="link inline-flex min-h-8 items-center text-[15px]">See all on the map</Link>
              </div>
              <Suspense fallback={<Skeleton className="m-5 h-80" />}><LatestReports /></Suspense>
            </div>
            <div className="space-y-7">
              <div>
                <h3 className="flex items-center gap-2 font-semibold"><Check aria-hidden className="size-5 text-teal-700" />What everyone can see</h3>
                <p className="mt-1.5 text-muted">The title, category, location, date and status of each complaint.</p>
              </div>
              <div>
                <h3 className="flex items-center gap-2 font-semibold"><Lock aria-hidden className="size-5 text-teal-700" />What stays private</h3>
                <p className="mt-1.5 text-muted">Your name, contact details, photo and full description. Only you and municipal staff can see them.</p>
              </div>
              <Link href="/register" className="btn-primary">Create a free account</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
