"use client";

import {
  Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

type Series = { key: string; label: string; color: string };

const TREND: Series[] = [
  { key: "received", label: "Received", color: "#d97f06" },
  { key: "resolved", label: "Resolved", color: "#0f9f84" },
];
const STAGES: Series[] = [
  { key: "waiting", label: "New or under review", color: "#d97f06" },
  { key: "active", label: "Assigned or in progress", color: "#2f6fd0" },
  { key: "resolved", label: "Resolved", color: "#0f9f84" },
];

const axis = { tick: { fill: "#526077", fontSize: 13 }, tickLine: false, axisLine: false } as const;
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const shortDate = (v: unknown) => day.format(new Date(`${v}T00:00:00Z`));

function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-sm" style={{ background: s.color }} />{s.label}
        </li>
      ))}
    </ul>
  );
}

type TipProps = { active?: boolean; label?: unknown; payload?: readonly { dataKey?: unknown; value?: unknown }[]; series: Series[]; title?: (label: unknown) => string };
function Tip({ active, label, payload, series, title = String }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-sm shadow-lg">
      <p className="font-semibold">{title(label)}</p>
      {series.map((s) => (
        <p key={s.key} className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-sm" style={{ background: s.color }} />
          {s.label}: <strong className="tabular-nums">{String(payload.find((p) => p.dataKey === s.key)?.value ?? 0)}</strong>
        </p>
      ))}
    </div>
  );
}

export function TrendChart({ data, weekly }: { data: { date: string; received: number; resolved: number }[]; weekly: boolean }) {
  return (
    <div>
      <Legend series={TREND} />
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
            <CartesianGrid vertical={false} stroke="#dae1ea" />
            <XAxis dataKey="date" {...axis} tickFormatter={shortDate} minTickGap={36} />
            <YAxis {...axis} allowDecimals={false} width={48} />
            <Tooltip
              cursor={{ stroke: "#a3b0c2" }}
              content={(p) => <Tip active={p.active} label={p.label} payload={p.payload} series={TREND} title={(l) => (weekly ? `Week from ${shortDate(l)}` : shortDate(l))} />}
            />
            {TREND.map((s) => (
              <Line key={s.key} dataKey={s.key} stroke={s.color} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Horizontal bars split by stage. The table view beside it lists the exact figures. */
export function StageChart({ data }: { data: { name: string; waiting: number; active: number; resolved: number }[] }) {
  return (
    <div>
      <Legend series={STAGES} />
      <div style={{ height: data.length * 42 + 30 }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 300 }}>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid horizontal={false} stroke="#dae1ea" />
            <XAxis type="number" {...axis} allowDecimals={false} />
            <YAxis type="category" dataKey="name" {...axis} tick={{ fill: "#0f1c2e", fontSize: 13 }} width={132} />
            <Tooltip cursor={{ fill: "#eef2f7" }} content={(p) => <Tip active={p.active} label={p.label} payload={p.payload} series={STAGES} />} />
            {STAGES.map((s) => (
              <Bar key={s.key} dataKey={s.key} stackId="stage" fill={s.color} stroke="#fff" strokeWidth={2} barSize={22} radius={3} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** A row may bring its own `fill`, for example a status colour. */
export function CountChart({ data, label, unit = "" }: { data: { name: string; count: number; fill?: string }[]; label: string; unit?: "%" | "" }) {
  const series = [{ key: "count", label, color: "#0f857a" }];
  return (
    <div style={{ height: data.length * 36 + 8 }}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 300 }}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 44, bottom: 0, left: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" {...axis} tick={{ fill: "#0f1c2e", fontSize: 13 }} width={132} interval={0} />
          <Tooltip cursor={{ fill: "#eef2f7" }} content={(p) => <Tip active={p.active} label={p.label} payload={p.payload} series={series} />} />
          <Bar dataKey="count" fill="#0f857a" barSize={18} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="count" position="right" formatter={(v) => `${v}${unit}`} fill="#0f1c2e" fontSize={13} fontWeight={600} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
