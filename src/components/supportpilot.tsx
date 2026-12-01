"use client";
import { useRef, useState } from "react";
import { TICKETS, type Ticket } from "@/lib/data";
import { heuristicDeps, runAgent, type Run } from "@/lib/agent";
import { liveDeps } from "@/lib/live";
import { addAudit, emptyState, validateTicket, type Decision } from "@/lib/store";
import { useStore } from "@/lib/use-store";
import { useAISettings } from "@/lib/ai-settings";
import { AIModePanel } from "./kit/ai-mode-panel";
import { Badge, Button, Card } from "./kit/ui";
import { TraceView } from "./trace-view";
import { ApprovalCard } from "./approval-card";
import { AuditPanel, CostPanel, EvalPanel } from "./panels";
import { cn } from "@/lib/cn";

const TABS = [["tickets", "Tickets"], ["audit", "Audit log"], ["evals", "Evals"], ["cost", "Cost"]] as const;
type Tab = (typeof TABS)[number][0];

export function SupportPilot() {
  const ai = useAISettings();
  const [state, update] = useStore();
  const [tab, setTab] = useState<Tab>("tickets");
  const [custom, setCustom] = useState<Ticket[]>([]);
  const [selId, setSelId] = useState<string | null>(null);
  const [runs, setRuns] = useState<Record<string, Run>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const [form, setForm] = useState({ subject: "", body: "", email: "" });
  const [formErr, setFormErr] = useState<string | null>(null);

  const tickets = [...TICKETS, ...custom];
  const sel = tickets.find((t) => t.id === selId) ?? null;
  const run = sel ? runs[sel.id] : undefined;
  const live = ai.mode === "byok";

  const execute = async (t: Ticket) => {
    setError(null);
    if (live && !ai.config) { setError("Enter your API key in the AI mode panel first, or switch to Demo mode."); return; }
    setBusy(true);
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      const r = await runAgent(t, live && ai.config ? liveDeps(ai.config, ctl.signal) : heuristicDeps, live ? "live" : "demo");
      setRuns((p) => ({ ...p, [t.id]: r }));
      update((s) => addAudit(s, t.id, "agent run", `${r.mode} · ${r.intent} · proposed ${r.proposal.kind}${r.proposal.amount !== undefined ? ` $${r.proposal.amount}` : ""}`));
    } catch (e) {
      if (!ctl.signal.aborted) setError(e instanceof Error ? e.message : "The live run failed.");
    } finally { setBusy(false); abort.current = null; }
  };
  const select = (t: Ticket) => { setSelId(t.id); setError(null); if (!live && !runs[t.id]) void execute(t); };

  const decide = (t: Ticket, r: Run, d: Omit<Decision, "at">) => {
    const at = new Date().toISOString();
    update((s) => addAudit({ ...s, decisions: { ...s.decisions, [t.id]: { ...d, at } } }, t.id, d.status === "approved" ? `approved ${d.kind}` : `rejected ${d.kind}`,
      `human reviewer${d.edited ? ", reply edited" : ""}${d.amount !== undefined ? `, $${d.amount}` : ""}${r.orderId ? `, ${r.orderId}` : ""}`, at));
  };
  const addCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateTicket(form.subject, form.body);
    if (err) { setFormErr(err); return; }
    setFormErr(null);
    const t: Ticket = { id: `C-${custom.length + 1}`, from: form.email.trim().toLowerCase() || "guest@example.com", subject: form.subject.trim() || "(no subject)", body: form.body.trim() };
    setCustom([...custom, t]);
    setForm({ subject: "", body: "", email: "" });
    select(t);
  };

  return (
    <div className="space-y-6">
      {!state.onboarded && (
        <Card className="border-primary/40" role="region" aria-label="Quick start">
          <h2 className="text-base font-semibold">Try it in 30 seconds</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            <li>Pick a sample ticket on the left. The agent runs and shows every tool it called.</li>
            <li>Read the proposed refund or reply. Nothing happens until you approve it.</li>
            <li>Check the Audit log, Evals and Cost tabs.</li>
          </ol>
          <Button className="mt-3" variant="outline" onClick={() => update((s) => ({ ...s, onboarded: true }))}>Got it</Button>
        </Card>
      )}
      <div role="tablist" aria-label="Sections" className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`} onClick={() => setTab(id)}
            className={cn("min-h-11 shrink-0 rounded-lg border px-3 text-sm", tab === id ? "border-primary bg-primary/10 font-medium" : "border-border hover:bg-muted")}>
            {label}{id === "audit" && state.audit.length ? ` (${state.audit.length})` : ""}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "audit" && <AuditPanel audit={state.audit} onReset={() => { update(() => ({ ...emptyState(), onboarded: true })); setRuns({}); }} />}
        {tab === "evals" && <EvalPanel />}
        {tab === "cost" && <CostPanel />}
        {tab === "tickets" && (
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <div className="space-y-4">
              <AIModePanel />
              <section aria-labelledby="inbox-h">
                <h2 id="inbox-h" className="text-sm font-semibold">Inbox ({tickets.length} sample tickets)</h2>
                <ul className="mt-2 space-y-2">
                  {tickets.map((t) => {
                    const d = state.decisions[t.id];
                    return (
                      <li key={t.id}>
                        <button onClick={() => select(t)} aria-pressed={selId === t.id}
                          className={cn("min-h-11 w-full rounded-lg border p-3 text-left text-sm", selId === t.id ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted")}>
                          <span className="flex items-center justify-between gap-2"><span className="font-medium">{t.subject}</span>
                            <Badge>{d ? (d.status === "approved" ? "Approved" : "Rejected") : "Open"}</Badge></span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{t.id} · {t.from}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
              <form onSubmit={addCustom} className="rounded-xl border border-border bg-card p-4" aria-labelledby="own-h" noValidate>
                <h2 id="own-h" className="text-sm font-semibold">Paste your own ticket</h2>
                <label htmlFor="f-email" className="mt-2 block text-xs font-medium">Customer email (optional; try a sample one, e.g. maya.chen@example.com)</label>
                <input id="f-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} maxLength={120} className="mt-1 min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm" />
                <label htmlFor="f-sub" className="mt-2 block text-xs font-medium">Subject</label>
                <input id="f-sub" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} maxLength={120} className="mt-1 min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm" />
                <label htmlFor="f-body" className="mt-2 block text-xs font-medium">Message ({form.body.length}/2000)</label>
                <textarea id="f-body" rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} maxLength={2000} className="mt-1 w-full rounded-lg border border-border bg-background p-3 text-sm" />
                {formErr && <p role="alert" className="mt-1 text-sm text-red-700 dark:text-red-300">{formErr}</p>}
                <Button type="submit" className="mt-2">Add and run</Button>
                <p className="mt-2 text-xs text-muted-foreground">Custom tickets are matched against the sample store (orders AF-48201 to AF-48208). Text stays in this tab.</p>
              </form>
            </div>

            <div className="min-w-0 space-y-4" aria-live="polite">
              {!sel ? (
                <Card><h2 className="text-base font-semibold">No ticket selected</h2><p className="mt-1 text-sm text-muted-foreground">Pick a ticket from the inbox to watch the agent work.</p>
                  <Button className="mt-3" onClick={() => select(TICKETS[0])}>Open the first sample ticket</Button></Card>
              ) : (
                <>
                  <Card>
                    <h2 className="text-base font-semibold">{sel.subject}</h2>
                    <p className="text-xs text-muted-foreground">{sel.id} · from {sel.from}</p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm">{sel.body}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button onClick={() => void execute(sel)} disabled={busy}>{busy ? "Running…" : run ? (live ? "Run again with live LLM" : "Run again") : live ? "Run with my key" : "Run agent"}</Button>
                      {busy && live && <Button variant="outline" onClick={() => abort.current?.abort()}>Cancel</Button>}
                      <Badge>{live ? "Live LLM via your key" : "Demo: rule-based, no LLM"}</Badge>
                    </div>
                    {busy && live && <p className="mt-2 text-sm text-muted-foreground" role="status">Calling {ai.provider}… this can take a few seconds.</p>}
                    {error && <p role="alert" className="mt-2 break-words rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200">{error} <button className="min-h-11 underline" onClick={() => void execute(sel)}>Retry</button></p>}
                  </Card>
                  {run && (<><TraceView run={run} /><ApprovalCard key={`${run.ticketId}-${run.steps.length}-${run.mode}-${run.proposal.reply.length}`} run={run} decision={state.decisions[sel.id]} onDecide={(d) => decide(sel, run, d)} /></>)}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
