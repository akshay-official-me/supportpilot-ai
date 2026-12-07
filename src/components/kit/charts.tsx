"use client";
import { useId } from "react";

/** Small dependency-free SVG charts. Colours come from CSS tokens so light and dark are both designed. */
export function Fig({ title, note, children, table }: { title: string; note?: string; children: React.ReactNode; table?: { head: string[]; rows: (string | number)[][] } }) {
  return (
    <figure className="rounded-xl border border-border bg-card p-5">
      <figcaption className="mb-3"><span className="block font-display text-lg font-semibold">{title}</span>{note && <span className="mt-0.5 block text-sm text-muted-foreground">{note}</span>}</figcaption>
      {children}
      {table && (
        <details className="mt-3 text-sm">
          <summary className="min-h-9 cursor-pointer py-1.5 text-muted-foreground underline-offset-4 hover:underline">Show the numbers</summary>
          <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label={`${title}: data table`}>
            <table className="tnum w-full min-w-[260px] text-left text-xs">
              <thead><tr className="border-b border-border text-muted-foreground">{table.head.map((h) => <th key={h} scope="col" className="py-1.5 pr-3 font-medium">{h}</th>)}</tr></thead>
              <tbody>{table.rows.map((r, i) => <tr key={i} className="border-b border-border/60">{r.map((c, j) => <td key={j} className="py-1.5 pr-3">{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}

export type Pt = { x: string; a: number; b: number };
export const shortDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
/** Paired day columns drawn in HTML, so labels stay at a readable size on any width and never collide. */
export function DayBars({ data, aLabel, bLabel, label }: { data: Pt[]; aLabel: string; bLabel: string; label: string }) {
  const max = Math.ceil(Math.max(4, ...data.map((d) => Math.max(d.a, d.b))) / 4) * 4;
  const ticks = [max, max / 2, 0];
  const bar = (n: number, tone: string) => (
    <span className={`relative w-1/2 max-w-3 rounded-t-sm ${tone}`} style={{ height: `${(n / max) * 100}%` }}>
      {n > 0 && <span className="tnum absolute bottom-full left-1/2 hidden -translate-x-1/2 text-[11px] leading-4 text-muted-foreground sm:block">{n}</span>}
    </span>
  );
  return (
    <div role="img" aria-label={label}>
      <p className="mb-5 flex gap-4 text-[13px] text-muted-foreground" aria-hidden>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-primary" />{aLabel}</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-accent" />{bLabel}</span>
        <span className="ml-auto">Tickets per day</span>
      </p>
      <div className="flex gap-2" aria-hidden>
        <div className="tnum relative h-40 w-5 shrink-0 text-right text-xs text-muted-foreground">
          {ticks.map((v) => <span key={v} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(v / max) * 100}%` }}>{v}</span>)}
        </div>
        <div className="relative flex h-40 min-w-0 flex-1 items-end gap-1 border-b border-border sm:gap-2">
          {ticks.slice(0, 2).map((v) => <span key={v} className="absolute inset-x-0 border-t border-border/60" style={{ bottom: `${(v / max) * 100}%` }} />)}
          {data.map((d) => (
            <div key={d.x} className="relative flex h-full min-w-0 flex-1 items-end justify-center gap-px" title={`${shortDay(d.x)}: ${d.a} ${aLabel.toLowerCase()}, ${d.b} ${bLabel.toLowerCase()}`}>
              {bar(d.a, "bg-primary")}{bar(d.b, "bg-accent")}
            </div>
          ))}
        </div>
      </div>
      <div className="tnum ml-7 mt-1.5 flex justify-between text-xs text-muted-foreground" aria-hidden>
        <span>{shortDay(data[0].x)}</span><span>{shortDay(data[Math.floor((data.length - 1) / 2)].x)}</span><span>{shortDay(data[data.length - 1].x)}</span>
      </div>
    </div>
  );
}

/** Horizontal bars, sorted by the caller. One accent for the emphasised row, ink for the rest. */
export function HBars({ rows, label, emphasise = 0, unit = "" }: { rows: { label: string; n: number }[]; label: string; emphasise?: number; unit?: string }) {
  const id = useId();
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul aria-label={label} className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={r.label + id} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_auto]">
          <span className="truncate" title={r.label}>{r.label}</span>
          <span className="h-3 rounded-full bg-muted" aria-hidden><span className="block h-3 rounded-full" style={{ width: `${(r.n / max) * 100}%`, background: i === emphasise ? "var(--accent)" : "var(--primary)", opacity: i === emphasise ? 1 : 0.75, transition: "width 220ms ease" }} /></span>
          <span className="tnum w-12 text-right font-medium">{r.n}{unit}</span>
        </li>
      ))}
    </ul>
  );
}

/** Stat tile: number first, plain-language label, optional delta line. */
export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "ok" | "bad" }) {
  return (
    <div className="bg-card p-4">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="tnum mt-1 font-display text-3xl font-semibold">{value}</p>
      {sub && <p className={`mt-0.5 text-xs ${tone === "ok" ? "text-ok" : tone === "bad" ? "text-bad" : "text-muted-foreground"}`}>{sub}</p>}
    </div>
  );
}
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const p = Math.min(100, (value / max) * 100);
  return <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${p}%`, background: p > 90 ? "var(--bad)" : "var(--primary)" }} /></div>;
}
