"use client";

import { useState } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

export interface Series<T> {
  key: keyof T & string;
  label: string;
  /** Defaults to the first palette slot. */
  color?: string;
  /** Comparison series are drawn as a quiet dashed line behind the main one. */
  muted?: boolean;
}

const axis = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
} as const;

const colorOf = <T,>(s: Series<T>) => s.color ?? (s.muted ? "var(--chart-muted)" : "var(--chart-1)");

function ChartTooltip<T>({
  active,
  payload,
  label,
  series,
  format,
  labelFormat,
}: {
  active?: boolean;
  payload?: { dataKey?: string | number; value?: number | null }[];
  label?: string | number;
  series: Series<T>[];
  format: (value: number) => string;
  labelFormat: (label: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-border">
      <p className="mb-1 text-muted-foreground">{labelFormat(String(label))}</p>
      {series.map((s) => {
        const value = payload.find((p) => p.dataKey === s.key)?.value;
        return value == null ? null : (
          <p key={s.key} className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ background: colorOf(s) }} />
            <span>{s.label}</span>
            <span className="ml-auto pl-4 font-semibold tabular-nums">{format(value)}</span>
          </p>
        );
      })}
    </div>
  );
}

export function Legend<T>({ series }: { series: Series<T>[] }) {
  if (series.length < 2) return null;
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full" style={{ background: colorOf(s) }} />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

interface ChartProps<T> {
  data: T[];
  x: keyof T & string;
  series: Series<T>[];
  format: (value: number) => string;
  /** Shorter form for the axis. */
  formatAxis?: (value: number) => string;
  labelFormat?: (label: string) => string;
  height?: number;
  /** What the chart shows, for screen readers and the table view. */
  title: string;
}

/** Every chart can be read as a table: same numbers, no colour needed. */
function WithTable<T>({ data, x, series, format, labelFormat = String, title, children }: ChartProps<T> & { children: React.ReactNode }) {
  const [table, setTable] = useState(false);
  return (
    <figure aria-label={title}>
      <div className="flex items-start justify-between gap-3">
        <Legend series={series} />
        <button
          type="button"
          onClick={() => setTable(!table)}
          className="-mt-0.5 mb-2 ml-auto shrink-0 rounded text-xs text-muted-foreground hover:text-foreground hover:underline"
        >
          {table ? "Show chart" : "Show table"}
        </button>
      </div>
      {table ? (
        <div className="scroll-slim max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-1.5 font-medium">{title}</th>
                {series.map((s) => (
                  <th key={s.key} className="py-1.5 text-right font-medium">{s.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, index) => (
                <tr key={index} className="border-t">
                  <td className="py-1.5">{labelFormat(String(row[x]))}</td>
                  {series.map((s) => (
                    <td key={s.key} className="py-1.5 text-right tabular-nums">
                      {row[s.key] == null ? "—" : format(Number(row[s.key]))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </figure>
  );
}

export function TrendChart<T extends object>(props: ChartProps<T>) {
  const { data, x, series, format, formatAxis = format, labelFormat = String, height = 260 } = props;
  const main = series.find((s) => !s.muted) ?? series[0];
  return (
    <WithTable {...props}>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={`fill-${main.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colorOf(main)} stopOpacity={0.18} />
              <stop offset="100%" stopColor={colorOf(main)} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey={x} {...axis} tickFormatter={(v) => labelFormat(String(v))} minTickGap={28} dy={6} />
          <YAxis {...axis} width={52} tickFormatter={formatAxis} tickCount={4} />
          <Tooltip
            cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1, strokeOpacity: 0.4 }}
            content={<ChartTooltip series={series} format={format} labelFormat={labelFormat} />}
          />
          {series
            .filter((s) => s.muted)
            .map((s) => (
              <Line key={s.key} dataKey={s.key} type="monotone" stroke={colorOf(s)} strokeWidth={2} strokeDasharray="4 4" dot={false} isAnimationActive={false} />
            ))}
          {series
            .filter((s) => !s.muted)
            .map((s) =>
              s.key === main.key ? (
                <Area key={s.key} dataKey={s.key} type="monotone" stroke={colorOf(s)} strokeWidth={2} fill={`url(#fill-${main.key})`} dot={false} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
              ) : (
                <Line key={s.key} dataKey={s.key} type="monotone" stroke={colorOf(s)} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
              ),
            )}
        </ComposedChart>
      </ResponsiveContainer>
    </WithTable>
  );
}

export function ColumnChart<T extends object>(props: ChartProps<T>) {
  const { data, x, series, format, formatAxis = format, labelFormat = String, height = 260 } = props;
  return (
    <WithTable {...props}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey={x} {...axis} tickFormatter={(v) => labelFormat(String(v))} minTickGap={16} dy={6} />
          <YAxis {...axis} width={52} tickFormatter={formatAxis} tickCount={4} />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.7 }}
            content={<ChartTooltip series={series} format={format} labelFormat={labelFormat} />}
          />
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} fill={colorOf(s)} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </WithTable>
  );
}

/** Ranked amounts with the number beside every bar. */
export function BarList({
  rows,
  format,
  color = "var(--chart-1)",
}: {
  rows: { key: string; label: React.ReactNode; value: number; note?: React.ReactNode }[];
  format: (value: number) => string;
  color?: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{row.label}</span>
            <span className="shrink-0 font-medium tabular-nums">
              {format(row.value)}
              {row.note && <span className="ml-2 font-normal text-muted-foreground">{row.note}</span>}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-chart-track">
            <div className="h-full rounded-full" style={{ width: `${Math.max((row.value / max) * 100, 0.5)}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const PARTS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

/** Shares of a whole: one bar, then the legend with amounts. */
export function ShareBar({ rows, format }: { rows: { key: string; label: string; value: number }[]; format: (value: number) => string }) {
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  if (total <= 0) return <p className="text-sm text-muted-foreground">Nothing billed yet.</p>;
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {rows.map((row, i) => (
          <div key={row.key} title={`${row.label}: ${format(row.value)}`} style={{ flexGrow: row.value, background: PARTS[i % PARTS.length] }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {rows.map((row, i) => (
          <li key={row.key} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: PARTS[i % PARTS.length] }} />
            <span className="flex-1 truncate">{row.label}</span>
            <span className="font-medium tabular-nums">{format(row.value)}</span>
            <span className="w-10 text-right text-muted-foreground tabular-nums">{Math.round((row.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const hourLabel = (hour: number) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;

/** Weekday by hour, one hue from light to dark. */
export function Heatmap({
  cells,
  format,
  measure,
}: {
  cells: { dow: number; hour: number; value: number }[];
  format: (value: number) => string;
  measure: string;
}) {
  const hours = [...new Set(cells.map((c) => c.hour))].sort((a, b) => a - b);
  const max = Math.max(...cells.map((c) => c.value), 1);
  const at = new Map(cells.map((c) => [`${c.dow}-${c.hour}`, c.value]));
  return (
    <div className="scroll-slim relative overflow-x-auto">
      <table className="w-full min-w-[36rem] table-fixed border-separate border-spacing-0.5 text-xs">
        <caption className="sr-only">{measure} by weekday and hour</caption>
        <thead>
          <tr>
            <th className="w-10" />
            {hours.map((h) => (
              <th key={h} className="pb-1 font-normal text-muted-foreground">{hourLabel(h)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[1, 2, 3, 4, 5, 6, 0].map((dow) => (
            <tr key={dow}>
              <th className="pr-2 text-left font-normal text-muted-foreground">{DOW[dow]}</th>
              {hours.map((h) => {
                const value = at.get(`${dow}-${h}`) ?? 0;
                const label = `${DOW[dow]} ${hourLabel(h)}: ${format(value)}`;
                return (
                  <td
                    key={h}
                    title={label}
                    className="h-8 rounded-[4px]"
                    style={{
                      background: value
                        ? `color-mix(in oklab, var(--chart-1) ${Math.round(12 + (value / max) * 88)}%, var(--card))`
                        : "var(--muted)",
                    }}
                  >
                    <span className="sr-only">{label}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        Quiet
        <span
          className={cn("h-2 w-28 rounded-full")}
          style={{ background: "linear-gradient(to right, color-mix(in oklab, var(--chart-1) 12%, var(--card)), var(--chart-1))" }}
        />
        Busy
      </div>
    </div>
  );
}
