"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const fmtWeek = (w: string) => new Date(`${w}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
const fmtEur = (v: number) => `€${v.toFixed(2)}`;

const tooltipStyle = {
  contentStyle: { borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12, boxShadow: "0 4px 12px rgba(15,23,42,0.08)" },
  labelStyle: { color: "#0f172a", fontWeight: 600, marginBottom: 4 },
};

export function WeeklyLineChart({
  data,
  series,
  markers = [],
  height = 240,
  format = "eur",
}: {
  data: Record<string, number | string | null>[];
  series: { key: string; name: string; color: string }[];
  markers?: { x: string; label: string }[];
  height?: number;
  format?: "eur" | "pct";
}) {
  const f = format === "eur" ? fmtEur : (v: number) => `${Math.round(v * 100)}%`;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="week" tickFormatter={fmtWeek} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
        <YAxis tickFormatter={f} tickLine={false} axisLine={false} width={56} domain={format === "pct" ? [0, 1] : [0, "auto"]} />
        <Tooltip {...tooltipStyle} labelFormatter={(l) => `Week of ${fmtWeek(String(l))}`} formatter={(v) => (typeof v === "number" ? f(v) : String(v))} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        {markers.map((m) => (
          <ReferenceLine key={m.x} x={m.x} stroke="#f43f5e" strokeDasharray="4 3" label={{ value: m.label, position: "insideTopLeft", fill: "#e11d48", fontSize: 11 }} />
        ))}
        {series.map((s) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} connectNulls isAnimationActive={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function StackedWeeklyBars({ data, series, height = 240 }: { data: Record<string, number | string>[]; series: { key: string; name: string; color: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="week" tickFormatter={fmtWeek} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
        <YAxis tickLine={false} axisLine={false} width={40} />
        <Tooltip {...tooltipStyle} labelFormatter={(l) => `Week of ${fmtWeek(String(l))}`} cursor={{ fill: "#f8fafc" }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} stackId="a" fill={s.color} radius={i === series.length - 1 ? [3, 3, 0, 0] : 0} isAnimationActive={false} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CumulativeSpendChart({ data, cap, height = 200 }: { data: { day: string; cumulative: number }[]; cap: number | null; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="day" tickFormatter={(d) => String(d).slice(8)} tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
        <YAxis tickFormatter={(v) => `€${v}`} tickLine={false} axisLine={false} width={52} />
        <Tooltip {...tooltipStyle} formatter={(v) => (typeof v === "number" ? fmtEur(v) : String(v))} />
        {cap != null && <ReferenceLine y={cap} stroke="#f43f5e" strokeDasharray="4 3" label={{ value: `Cap €${cap}`, position: "insideTopRight", fill: "#e11d48", fontSize: 11 }} />}
        <Area type="monotone" dataKey="cumulative" name="Cumulative spend" stroke="#6366f1" strokeWidth={2} fill="url(#spendFill)" isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function GroupedBars({
  data,
  series,
  height = 220,
  format = "eur",
}: {
  data: Record<string, number | string | null>[];
  series: { key: string; name: string; color: string }[];
  height?: number;
  format?: "eur" | "pct";
}) {
  const f = format === "eur" ? fmtEur : (v: number) => `${Math.round(v * 100)}%`;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }} barGap={4}>
        <CartesianGrid stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "#e2e8f0" }} />
        <YAxis tickFormatter={f} tickLine={false} axisLine={false} width={52} domain={format === "pct" ? [0, 1] : [0, "auto"]} />
        <Tooltip {...tooltipStyle} formatter={(v) => (typeof v === "number" ? f(v) : String(v))} cursor={{ fill: "#f8fafc" }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[3, 3, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
