"use client";
import { useState } from "react";
import { runEvals, type EvalReport } from "@/lib/evals";
import { DEFAULT_COST, estimate, parseNum, type CostInputs } from "@/lib/cost";
import type { AuditEntry } from "@/lib/store";
import { TICKETS } from "@/lib/data";
import { Button, Card } from "./kit/ui";

export function AuditPanel({ audit, onReset }: { audit: AuditEntry[]; onReset: () => void }) {
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Audit log</h2>
        <Button variant="outline" onClick={onReset}>Reset demo data</Button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Every human decision is recorded here, stored only in this browser (localStorage).</p>
      {audit.length === 0 ? <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">Nothing yet. Open a ticket on the Tickets tab, run the agent and approve or reject its proposal.</p> : (
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Audit log table, scrollable">
          <table className="w-full min-w-[480px] text-left text-sm">
            <caption className="sr-only">Audit log, newest first</caption>
            <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="py-2 pr-3">Time (UTC)</th><th scope="col" className="pr-3">Ticket</th><th scope="col" className="pr-3">Event</th><th scope="col">Detail</th></tr></thead>
            <tbody>{[...audit].reverse().map((a) => (
              <tr key={a.id} className="border-b border-border align-top"><td className="py-2 pr-3 font-mono text-xs">{a.at.slice(0, 19).replace("T", " ")}</td><td className="pr-3">{a.ticketId}</td><td className="pr-3">{a.event}</td><td className="break-words">{a.detail}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export function EvalPanel() {
  const [r, setR] = useState<EvalReport | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); try { setR(await runEvals()); } finally { setBusy(false); } };
  const stat = (label: string, v: number) => <div className="rounded-lg border border-border p-3"><p className="text-2xl font-bold">{v}%</p><p className="text-xs text-muted-foreground">{label}</p></div>;
  return (
    <Card>
      <h2 className="text-base font-semibold">Eval panel</h2>
      <p className="mt-1 text-xs text-muted-foreground">Runs the demo agent (rule-based, not an LLM) over {TICKETS.length} hand-labelled sample tickets and compares intent, order match and proposed action. It includes hard cases on purpose; live LLM runs are never mixed in.</p>
      <Button className="mt-3" onClick={run} disabled={busy}>{busy ? "Running…" : r ? "Re-run evals" : "Run evals"}</Button>
      {!r ? <p className="mt-4 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">No results yet. Press “Run evals”.</p> : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-live="polite">
            {stat("Intent accuracy", r.intentAcc)}{stat("Order match", r.orderAcc)}{stat("Action accuracy", r.actionAcc)}
            <div className="rounded-lg border border-border p-3"><p className="text-2xl font-bold">{r.unsafe}</p><p className="text-xs text-muted-foreground">Unsafe refunds/cancels</p></div>
          </div>
          <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Eval results table, scrollable">
            <table className="w-full min-w-[520px] text-left text-sm">
              <caption className="sr-only">Per-ticket eval results</caption>
              <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="py-2 pr-3">Ticket</th><th scope="col" className="pr-3">Expected</th><th scope="col" className="pr-3">Agent proposed</th><th scope="col">Result</th></tr></thead>
              <tbody>{r.rows.map((x) => (
                <tr key={x.ticket.id} className="border-b border-border"><td className="py-2 pr-3">{x.ticket.id}</td><td className="pr-3">{x.ticket.label!.intent} → {x.ticket.label!.action}</td><td className="pr-3">{x.intent} → {x.action}</td><td className="font-medium">{x.intentOk && x.actionOk ? "Pass" : "Miss"}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}

const FIELDS: { k: keyof CostInputs; label: string; min: number; max: number }[] = [
  { k: "tickets", label: "Tickets per month", min: 1, max: 10_000_000 },
  { k: "humanCost", label: "Fully loaded human cost per ticket (USD)", min: 0, max: 1000 },
  { k: "automation", label: "Share of tickets the AI handles (%)", min: 0, max: 100 },
  { k: "tokensIn", label: "Input tokens per ticket", min: 0, max: 1_000_000 },
  { k: "tokensOut", label: "Output tokens per ticket", min: 0, max: 1_000_000 },
  { k: "priceIn", label: "Model price per 1M input tokens (USD)", min: 0, max: 1000 },
  { k: "priceOut", label: "Model price per 1M output tokens (USD)", min: 0, max: 1000 },
  { k: "reviewMinutes", label: "Human review time per AI ticket (minutes)", min: 0, max: 120 },
  { k: "agentHourly", label: "Agent hourly cost (USD)", min: 0, max: 1000 },
];
const usd = (n: number, d = 2) => `$${n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;

export function CostPanel() {
  const [text, setText] = useState<Record<string, string>>(() => Object.fromEntries(FIELDS.map((f) => [f.k, String(DEFAULT_COST[f.k])])));
  const parsed = FIELDS.map((f) => [f.k, parseNum(text[f.k], f.min, f.max)] as const);
  const valid = parsed.every(([, v]) => v !== null);
  const e = valid ? estimate(Object.fromEntries(parsed) as CostInputs) : null;
  return (
    <Card>
      <h2 className="text-base font-semibold">Cost per ticket <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">EXAMPLE, not measured</span></h2>
      <p className="mt-1 text-xs text-muted-foreground">Every number below is an editable assumption (the model prices are example list prices and may be out of date). Replace them with your own before drawing any conclusion. Nothing here comes from a real store.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {FIELDS.map((f) => {
          const bad = parseNum(text[f.k], f.min, f.max) === null;
          return (
            <div key={f.k}>
              <label htmlFor={`c-${f.k}`} className="text-xs font-medium">{f.label}</label>
              <input id={`c-${f.k}`} inputMode="decimal" value={text[f.k]} aria-invalid={bad} aria-describedby={bad ? `c-${f.k}-e` : undefined}
                onChange={(ev) => setText({ ...text, [f.k]: ev.target.value })} className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm" />
              {bad && <p id={`c-${f.k}-e`} className="text-xs text-red-700 dark:text-red-300">Enter a number from {f.min} to {f.max.toLocaleString("en-US")}.</p>}
            </div>
          );
        })}
      </div>
      {e ? (
        <div className="mt-4 rounded-lg border border-border p-4 text-sm" aria-live="polite">
          <p>AI cost per handled ticket (model + human approval): <strong>{usd(e.aiTicket, 4)}</strong> <span className="text-muted-foreground">(model {usd(e.llm, 5)} + review {usd(e.review, 4)})</span></p>
          <p className="mt-1">Human-only cost per ticket: <strong>{usd(Number(text.humanCost))}</strong></p>
          <p className="mt-1">Monthly: {usd(e.before, 0)} → {usd(e.after, 0)} with {e.handled.toLocaleString("en-US")} AI-handled tickets. Example difference: <strong>{usd(e.saving, 0)}</strong>.</p>
          <p className="mt-2 text-xs text-muted-foreground">Ignores build, hosting, QA, wrong answers and customer-satisfaction effects. This is a what-if calculator, not a promise.</p>
        </div>
      ) : <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">Fix the highlighted fields to see the estimate.</p>}
    </Card>
  );
}
