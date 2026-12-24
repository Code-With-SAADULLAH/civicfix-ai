import Link from "next/link";

export function Logo({ href = "/", light = false, suffix }: { href?: "/" | "/admin"; light?: boolean; suffix?: string }) {
  return (
    <Link href={href} className={`flex items-center gap-2.5 font-display text-lg font-bold tracking-tight ${light ? "text-white" : "text-brand-900"}`}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="7" fill={light ? "#e6f5c8" : "#00463c"} />
        <path d="M16 5.500c-4.700 0-8.500 3.700-8.500 8.300C7.500 20 16 27 16 27s8.500-7 8.500-13.200c0-4.600-3.800-8.300-8.500-8.300Z" fill={light ? "#00463c" : "#e6f5c8"} />
        <path d="m12 13.900 3 3 5.200-5.600" fill="none" stroke={light ? "#e6f5c8" : "#00463c"} strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>CivicFix AI{suffix && <span className="ml-1.5 font-medium opacity-75">{suffix}</span>}</span>
    </Link>
  );
}
