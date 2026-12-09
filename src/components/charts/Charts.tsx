"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { formatCompact, formatCurrency } from "@/lib/utils";
import { Card, CardTitle } from "../ui";

const axisTick = { fontSize: 11, fill: "var(--faint)" };

function ChartTooltip({ active, payload, label, suffix }: any) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s: number, p: any) => s + (p.value || 0), 0);
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <div className="text-muted">
        {label}
        {suffix}
      </div>
      <div className="num text-sm font-semibold">{formatCurrency(total)}</div>
      {payload.length > 1 &&
        payload.map((p: any) => (
          <div key={p.dataKey} className="num mt-0.5 flex items-center justify-between gap-4 text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.color }} />
              {p.dataKey}
            </span>
            {formatCurrency(p.value || 0)}
          </div>
        ))}
    </div>
  );
}

/** Ayın günlerine göre harcama. */
export function DailyChart({ data }: { data: { day: string; amount: number }[] }) {
  return (
    <Card>
      <CardTitle>Günlere göre</CardTitle>
      <div className="-ml-2 h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={axisTick} interval="preserveStartEnd" minTickGap={8} />
            <YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={formatCompact} width={44} />
            <Tooltip content={<ChartTooltip suffix=". gün" />} cursor={{ fill: "var(--surface-2)" }} />
            <Bar dataKey="amount" fill="var(--accent)" radius={[3, 3, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

/** Yılın aylarına göre, iki kişi üst üste. */
export function YearlyChart({ data, p1, p2 }: { data: any[]; p1: string; p2: string }) {
  return (
    <Card>
      <CardTitle
        aside={
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-p1" />
              {p1}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-p2" />
              {p2}
            </span>
          </span>
        }
      >
        Aylara göre
      </CardTitle>
      <div className="-ml-2 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ ...axisTick, fontSize: 10 }} interval={0} />
            <YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={formatCompact} width={44} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--surface-2)" }} />
            <Bar dataKey={p1} stackId="a" fill="var(--p1)" maxBarSize={28} />
            <Bar dataKey={p2} stackId="a" fill="var(--p2)" radius={[3, 3, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
