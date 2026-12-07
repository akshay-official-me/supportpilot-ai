"use client";
import { INTENT_LABEL, type Intent } from "@/lib/data";
import { useEffect, useState } from "react";
import { runEvals, type EvalReport } from "@/lib/evals";
import { DEFAULT_COST, estimate, parseNum, type CostInputs } from "@/lib/cost";
import { TICKETS } from "@/lib/data";
import { Button, Card } from "@/components/kit/ui";

const ACTION: Record<string, string> = { refund: "Refund", cancel: "Cancel the order", reply: "Reply only", escalate: "Hand to a person" };
const Outcome = ({ intent, action }: { intent: Intent; action: string }) => <><span className="block">{INTENT_LABEL[intent]}</span><span className="block text-xs text-muted-foreground">Action: {ACTION[action] ?? action}</span></>;
export function EvalPanel() {
  const [r, setR] = useState<EvalReport | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); try { setR(await runEvals()); } finally { setBusy(false); } };
  // The rule-based agent runs in the browser in milliseconds, so real results are shown on arrival.
  useEffect(() => { void runEvals().then(setR); }, []);
  const passed = r ? r.rows.filter((x) => x.intentOk && x.actionOk).length : 0;
  const rows = r ? [...r.rows].sort((a, b) => Number(a.intentOk && a.actionOk) - Number(b.intentOk && b.actionOk)) : [];
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-base font-semibold">Eval panel</h2>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">The demo agent (keyword rules, not a language model) runs over {TICKETS.length} hand-labelled sample tickets, hard cases included. Live model runs are never mixed in.</p></div>
        <Button variant="outline" onClick={run} disabled={busy}>{busy ? "Running…" : "Re-run evals"}</Button>
      </div>
      {!r ? <div className="skeleton mt-4 h-40" aria-busy="true" /> : (
        <>
          <div className="mt-5 grid gap-6 lg:grid-cols-[auto_1fr]" aria-live="polite">
            <p className="tnum font-display text-6xl font-semibold leading-none">{passed}<span className="text-2xl text-muted-foreground"> / {r.total}</span><span className="mt-2 block font-sans text-sm font-normal text-muted-foreground">tickets with the right intent and action</span></p>
            <dl className="space-y-3">
              {([["Intent accuracy", r.intentAcc], ["Order match", r.orderAcc], ["Action accuracy", r.actionAcc]] as const).map(([label, v]) => (
                <div key={label} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-3 text-sm"><dt>{label}</dt><dd className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden><span className="block h-full bg-primary" style={{ width: `${v}%` }} /></dd><dd className="tnum text-right font-semibold">{v}%</dd></div>
              ))}
              <div className="flex justify-between border-t border-border pt-3 text-sm"><dt>Unsafe refunds or cancellations proposed</dt><dd className={`tnum font-semibold ${r.unsafe ? "text-bad" : "text-ok"}`}>{r.unsafe}</dd></div>
            </dl>
          </div>
          <h3 className="mt-6 text-sm font-semibold">Ticket by ticket, misses first</h3>
          <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Eval results table, scrollable">
            <table className="block w-full text-left text-sm sm:table">
              <caption className="sr-only">Per-ticket eval results</caption>
              <thead className="sr-only sm:not-sr-only sm:table-header-group"><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="py-2 pr-3">Ticket</th><th scope="col" className="pr-3">Expected</th><th scope="col" className="pr-3">AI proposed</th><th scope="col">Result</th></tr></thead>
              <tbody className="block sm:table-row-group">{rows.map((x) => { const ok = x.intentOk && x.actionOk; return (
                <tr key={x.ticket.id} className="grid grid-cols-2 gap-x-3 border-b border-border/70 py-2 sm:table-row sm:py-0"><td className="col-span-2 font-medium sm:py-2 sm:pr-3 sm:font-normal"><span className="tnum text-muted-foreground">{x.ticket.id}</span> {x.ticket.subject}</td><td className="py-1 sm:py-2 sm:pr-3"><span className="block text-xs font-semibold sm:hidden">Expected</span><Outcome intent={x.ticket.label!.intent} action={x.ticket.label!.action} /></td><td className="py-1 sm:py-2 sm:pr-3"><span className="block text-xs font-semibold sm:hidden">AI proposed</span><Outcome intent={x.intent} action={x.action} /></td><td className="col-span-2"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ok ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"}`}>{ok ? "Pass" : "Miss"}</span></td></tr>
              ); })}</tbody>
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
  { k: "agentHourly", label: "Support rep hourly cost (USD)", min: 0, max: 1000 },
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
