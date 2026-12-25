import Link from "next/link";
import { BRAND } from "@/lib/brand";

export function Logo({ href = "/", light = false, suffix }: { href?: "/" | "/admin"; light?: boolean; suffix?: string }) {
  return (
    <Link href={href} className={`flex items-center gap-2.5 text-xl font-bold tracking-tight ${light ? "text-white" : "text-navy-900"}`}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="6" className={light ? "fill-teal-600" : "fill-navy-900"} />
        <path d="M16 4.500c-5.200 0-9.300 4-9.300 9.100C6.700 20.400 16 28 16 28s9.300-7.600 9.300-14.400c0-5.100-4.100-9.100-9.300-9.100Z" fill="#fff" />
        <path d="m11.700 13.700 3.200 3.200 5.600-6" fill="none" className={light ? "stroke-navy-900" : "stroke-teal-600"} strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="leading-none">
        {BRAND.name}
        {suffix && <span className="mt-1 block text-xs font-medium tracking-normal opacity-75">{suffix}</span>}
      </span>
    </Link>
  );
}
