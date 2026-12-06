"use client";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { INTENT_LABEL, ORDERS } from "@/lib/data";
import { heuristicDeps, runAgent, type Deps, type Run } from "@/lib/agent";
import { liveDeps } from "@/lib/live";
import { useAISettings } from "@/lib/ai-settings";
import { fakeStream } from "@/lib/stream";
import { sourcesFor, confidenceBand } from "@/lib/sources";
import { addAudit, addNotice, can, markStep, me, patchTicket, MAX_REPLY, validateRefund, validateReply, nowIso, ROLE_LABEL, type Decision, type State, type TicketRec } from "@/lib/db";
import { slaOf, stepOutput, timeAgo } from "@/lib/inbox";
import { money } from "@/lib/tools";
import { cn } from "@/lib/cn";
import { Badge, Button, ErrorBox, inputCls } from "@/components/kit/ui";
import { Icon, ToolIcon } from "@/components/kit/icons";
import { Meter } from "@/components/kit/charts";
import { useToast } from "@/components/kit/toast";
import { useWorkspace } from "./workspace";

const VERB = { refund: "Refund", cancel: "Cancel order", reply: "Send reply", escalate: "Hand off to a human" } as const;
const OK = { refund: "Approve refund & send", cancel: "Approve cancellation & send", reply: "Approve & send reply", escalate: "Confirm hand-off" } as const;
type Phase = "idle" | "running" | "streaming" | "done" | "error";

export function TicketDetail({ ticket: t, onBack }: { ticket: TicketRec; onBack: () => void }) {
  const { s, update, now } = useWorkspace();
  const toast = useToast();
  const ai = useAISettings();
  const user = me(s)!;
  const canApprove = can(user.role, "approve");
  const canAssign = can(user.role, "assign");
  const [phase, setPhase] = useState<Phase>(t.run ? "done" : "idle");
  const [shown, setShown] = useState(t.run ? t.run.steps.length : 0);
  const [draft, setDraft] = useState(t.run?.proposal.reply ?? "");
  const [amount, setAmount] = useState(t.run?.proposal.amount !== undefined ? String(t.run.proposal.amount) : "");
  const [err, setErr] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [, setEdit] = useState(false);
  const [rerunText, setRerunText] = useState(t.body);
  const [instruction, setInstruction] = useState("");
  const [openSrc, setOpenSrc] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const abort = useRef<AbortController | null>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const live = ai.mode === "byok";
  const run = t.run;
  const order = ORDERS.find((o) => o.id === run?.orderId);
  const decided = !!t.decision && t.status !== "open";
  const sla = slaOf(t, now);
  const history = Object.values(s.tickets).filter((x) => x.from === t.from && x.id !== t.id);

  const execute = useCallback(async (opts: { body?: string; instruction?: string } = {}) => {
    setErr(null);
    if (live && !ai.config) { setErr("Add your API key in Settings → AI model, or switch back to demo mode."); setPhase("idle"); return; }
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setPhase("running"); setShown(0); setDraft("");
    const body = opts.body ?? t.body;
    let streamed = false;
    try {
      const deps: Deps = live && ai.config ? liveDeps(ai.config, ctl.signal, (c) => { streamed = true; setPhase("streaming"); setDraft((d) => d + c); }, opts.instruction) : heuristicDeps;
      const r: Run = await runAgent({ id: t.id, from: t.from, subject: t.subject, body }, deps, live ? "live" : "demo");
      if (ctl.signal.aborted) return;
      update((x) => markStep(addAudit(patchTicket(x, t.id, { run: r, body, decision: undefined, status: "open", resolvedAt: undefined }), t.id, "agent run", `${r.mode} · ${INTENT_LABEL[r.intent]} · proposed ${r.proposal.kind}${r.proposal.amount !== undefined ? ` $${r.proposal.amount}` : ""}${opts.instruction ? " · with reviewer instruction" : ""}`), "run"));
      setAmount(r.proposal.amount !== undefined ? String(r.proposal.amount) : "");
      // Reveal the trace step by step, then stream the draft (simulated in demo mode, real in live mode).
      for (let i = 1; i <= r.steps.length; i++) { if (ctl.signal.aborted) return; setShown(i); await new Promise((res) => setTimeout(res, live ? 0 : 140)); }
      if (!streamed) { setPhase("streaming"); let acc = ""; for await (const ch of fakeStream(r.proposal.reply, ctl.signal)) { acc += ch; setDraft(acc); } if (ctl.signal.aborted) return; }
      setDraft(r.proposal.reply);
      setPhase("done");
    } catch (e) {
      if (!ctl.signal.aborted) { setErr(e instanceof Error ? e.message : "The agent run failed."); setPhase("error"); }
    }
  }, [ai.config, live, t.body, t.from, t.id, t.subject, update]);

  // Auto-run once when an open ticket has never been run (demo workspace feels alive).
  const auto = useRef(false);
  useEffect(() => { if (!auto.current && !t.run && t.status === "open" && s.settings.autoRun && canApprove) { auto.current = true; void execute(); } }, [t.run, t.status, s.settings.autoRun, canApprove, execute]);
  useEffect(() => () => abort.current?.abort(), []);


  const decide = (status: Decision["status"]) => {
    if (!run || !canApprove) return;
    const moneyKind = run.proposal.kind === "refund" || run.proposal.kind === "cancel";
    if (status === "approved") {
      const e = validateReply(draft) ?? (moneyKind ? validateRefund(Number(amount), order?.total ?? 0) : null);
      if (e) { setFormErr(e); return; }
    }
    setFormErr(null);
    const prev = t;
    const d: Decision = { status, at: nowIso(s), by: s.me!, reply: draft, kind: run.proposal.kind, amount: moneyKind ? Number(amount) : undefined, edited: draft !== run.proposal.reply };
    const newStatus = status === "approved" ? (run.proposal.kind === "escalate" ? "escalated" : "resolved") : "open";
    update((x) => {
      let n = patchTicket(x, t.id, { decision: d, status: newStatus, assignee: t.assignee ?? x.me, resolvedAt: newStatus === "resolved" ? d.at : undefined, tags: status === "rejected" ? [...new Set([...t.tags, "needs human reply"])] : t.tags });
      n = addAudit(n, t.id, `${status} ${d.kind}`, `${d.edited ? "reply edited, " : ""}${d.amount !== undefined ? `$${d.amount}, ` : ""}${run.orderId ?? "no order"}`);
      if (newStatus === "escalated") n = addNotice(n, `Escalated: ${t.id}`, `${t.subject}. Waiting for a senior agent.`, `/app/inbox/?t=${t.id}`);
      return markStep(n, "approve");
    });
    toast(status === "approved" ? `${VERB[d.kind]} approved (simulated: nothing was sent)` : "Draft rejected. Ticket stays open for a human reply.", {
      undo: () => update((x) => addAudit(patchTicket(x, t.id, { decision: prev.decision, status: prev.status, resolvedAt: prev.resolvedAt, tags: prev.tags, assignee: prev.assignee }), t.id, "decision undone", "reverted by reviewer")),
    });
  };
  // Keyboard: a approve, r regenerate, e edit.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "r" && phase !== "running" && phase !== "streaming") void execute();
      if (e.key === "e" && phase === "done" && !decided) { setEdit(true); setTimeout(() => draftRef.current?.focus(), 0); }
      if (e.key === "a" && phase === "done" && !decided) decide("approved");
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  const reopen = () => { update((x) => addAudit(patchTicket(x, t.id, { decision: undefined, status: "open", resolvedAt: undefined }), t.id, "reopened", "ticket reopened")); setPhase(t.run ? "done" : "idle"); };
  const addNote = () => { if (!note.trim()) return; update((x) => addAudit(patchTicket(x, t.id, { notes: [...t.notes, { at: nowIso(x), by: x.me!, text: note.trim().slice(0, 500) }] }), t.id, "note added", note.trim().slice(0, 80))); setNote(""); };
  const sources = run ? sourcesFor(t, run) : [];
  const moneyKind = run && (run.proposal.kind === "refund" || run.proposal.kind === "cancel");

  const deciding = !!run && shown >= run.steps.length && !decided && canApprove;
  const busy = phase === "running" || phase === "streaming";
  const traced = !!run && shown >= run.steps.length;
  const box = "border-t border-border px-4 py-4";
  const h3 = "text-sm font-semibold";
  const select = "min-h-9 rounded-lg border border-border bg-background px-2 text-sm text-foreground disabled:opacity-60";
  return (
    <article className={cn("slidein flex min-w-0 flex-col lg:min-h-full xl:grid xl:grid-cols-[minmax(0,1fr)_320px]", deciding && "max-lg:pb-28")} aria-label={`Ticket ${t.id}`}>
      <div className="flex min-w-0 flex-col">
      <div className="min-w-0 px-4 pt-3 sm:px-6">
        <div className="no-print flex flex-wrap items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 lg:hidden"><Icon name="chevron" size={14} className="rotate-180" />Inbox</Button>
          <span className="tnum text-xs text-muted-foreground">{t.id} · via {t.channel}</span>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => { void navigator.clipboard?.writeText(`${location.origin}/app/inbox/?t=${t.id}`); toast("Link copied. It opens this ticket in this browser's workspace."); }}><Icon name="link" size={14} />Copy link</Button>
          <Button variant="ghost" size="sm" onClick={() => window.print()}><Icon name="download" size={14} />Print</Button>
        </div>
        <h2 className="mt-1 font-display text-2xl font-semibold sm:text-3xl">{t.subject}</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone={t.status === "resolved" ? "ok" : t.status === "escalated" ? "warn" : "info"}>{t.status === "resolved" ? "Resolved" : t.status === "escalated" ? "Escalated" : "Open"}</Badge>
          {t.priority === "high" && <Badge tone="bad">High priority</Badge>}
          {sla.state !== "done" && <Badge tone={sla.state === "breached" ? "bad" : sla.state === "risk" ? "warn" : "neutral"}><Icon name="clock" size={12} />{sla.label}</Badge>}
          {t.csat && <Badge tone={t.csat >= 4 ? "ok" : "warn"}>CSAT {t.csat}/5</Badge>}
          {t.tags.map((g) => <Badge key={g}>{g}</Badge>)}
        </div>
        <div className="my-4 max-w-2xl">
          <p className="mb-1 text-xs text-muted-foreground"><span className="font-semibold text-foreground">{t.name}</span> · <span className="break-all">{t.from}</span> · {timeAgo(t.createdAt, now)}</p>
          <div className="whitespace-pre-wrap rounded-2xl rounded-tl-sm border border-border bg-card p-4 text-[15px] leading-relaxed">{t.body}</div>
          {history.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{history.length} earlier ticket{history.length > 1 ? "s" : ""} from this customer: {history.slice(0, 3).map((h) => <Link key={h.id} className="underline" href={`/app/inbox/?t=${h.id}`}>{h.id}</Link>).reduce<React.ReactNode[]>((a, x, i) => (i ? [...a, ", ", x] : [x]), [])}</p>}
        </div>
      </div>

      <div className="min-w-0 flex-1 px-4 pb-4 sm:px-6">
        {!canApprove && !decided && <p className="mb-3 max-w-2xl rounded-lg bg-warn-bg p-3 text-sm text-warn">Your role ({ROLE_LABEL[user.role]}) is read-only. An Admin or Agent can approve actions.</p>}
        {run && traced && (
          <section className={cn("max-w-2xl rounded-2xl rounded-tr-sm border bg-card p-4 xl:ml-8", decided ? "border-border" : "border-2 border-primary/40")} aria-labelledby="dr-h">
            {decided ? (
              <>
                <h3 id="dr-h" className="font-display text-lg font-semibold">Decision recorded</h3>
                <p className="mt-1 text-sm"><strong>{t.decision!.status === "approved" ? "Approved" : "Rejected"}</strong> by {s.members.find((m) => m.id === t.decision!.by)?.name ?? "a reviewer"}: {VERB[t.decision!.kind]}{t.decision!.amount !== undefined ? ` ${money(t.decision!.amount)}` : ""}{t.decision!.edited ? " (reply edited)" : ""}.</p>
                <p className="mt-3 whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm">{t.decision!.reply}</p>
                <p className="mt-2 text-xs text-muted-foreground">Simulated: no email was sent and no money moved.</p>
                <Button variant="outline" size="sm" className="mt-3" disabled={!canApprove} onClick={reopen}>Reopen ticket</Button>
              </>
            ) : (
              <>
                <h3 id="dr-h" className="font-display text-lg font-semibold">Proposed action: needs your approval</h3>
                <p className="mt-1 text-sm"><strong>{VERB[run.proposal.kind]}</strong>{moneyKind && order ? ` for order ${order.id}` : ""}. <span className="text-muted-foreground">{run.proposal.reason}</span></p>
                {moneyKind && (
                  <div className="mt-3 flex flex-wrap items-center gap-2"><label htmlFor="amt" className="text-xs font-medium">Amount (USD, max {order ? money(order.total) : "n/a"})</label>
                    <input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={phase !== "done" || !canApprove} className={cn(inputCls, "w-28")} /></div>
                )}
                <div className="mt-3 flex items-center justify-between gap-2"><label htmlFor="reply" className="text-xs font-medium">Draft reply {phase === "streaming" ? "(writing…)" : `(${draft.length}/${MAX_REPLY})`}</label>
                  {phase === "done" && canApprove && <select aria-label="Insert a macro" className={cn(select, "max-w-[10rem] text-xs")} value="" onChange={(e) => { const m = s.macros.find((x) => x.id === e.target.value); if (m) { setDraft(m.body.replace("{{name}}", t.name.split(" ")[0])); update((x) => ({ ...x, macros: x.macros.map((y) => (y.id === m.id ? { ...y, uses: y.uses + 1 } : y)) })); toast(`Macro “${m.title}” inserted`); } }}>
                    <option value="">Insert macro…</option>{s.macros.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>}</div>
                {phase === "streaming" ? <div className="caret mt-1 min-h-40 whitespace-pre-wrap rounded-lg border border-border bg-background p-3 text-sm" aria-label="Draft reply, streaming">{draft}</div> :
                  <ReplyBox boxRef={draftRef} readOnly={!canApprove} value={draft} onChange={(v) => { setDraft(v); setEdit(true); }} />}
                {sources.length > 0 && (
                  <div className="mt-2"><p className="text-xs font-medium">Sources used</p>
                    <ul className="mt-1 flex flex-wrap gap-1.5">{sources.map((x, i) => <li key={x.id}><button onClick={() => setOpenSrc(openSrc === x.id ? null : x.id)} aria-expanded={openSrc === x.id} className="min-h-9 rounded-lg border border-border bg-muted px-2.5 text-xs hover:border-primary"><span className="font-mono text-accent">[{i + 1}]</span> {x.title}</button></li>)}</ul>
                    {sources.filter((x) => x.id === openSrc).map((x) => <p key={x.id} className="mt-2 rounded-lg border border-border p-3 text-sm text-muted-foreground"><strong className="text-foreground">{x.title}:</strong> {x.excerpt}</p>)}</div>
                )}
                {canApprove && <>
                  <details className="mt-3 border-t border-border pt-2">
                    <summary className="min-h-9 cursor-pointer py-1.5 text-sm font-medium">Edit the ticket or add an instruction, then re-run</summary>
                    <label htmlFor="rr" className="mt-2 block text-xs font-medium">Customer message (corrects what the agent reads)</label>
                    <textarea id="rr" rows={3} value={rerunText} onChange={(e) => setRerunText(e.target.value)} maxLength={2000} className="mt-1 w-full rounded-lg border border-border bg-background p-2 text-sm" />
                    <label htmlFor="ins" className="mt-2 block text-xs font-medium">Instruction for the drafter {live ? "" : "(used only with a live model)"}</label>
                    <input id="ins" value={instruction} onChange={(e) => setInstruction(e.target.value)} placeholder="e.g. Shorter, and mention the 5-day refund timeline" className={cn(inputCls, "mt-1")} maxLength={300} />
                    <Button size="sm" className="mt-2" disabled={busy || !rerunText.trim()} onClick={() => void execute({ body: rerunText, instruction })}>Re-run agent</Button>
                  </details>
                </>}
              </>
            )}
          </section>
        )}
      </div>
      {deciding && run && (
        <div role="region" aria-label="Decision bar" className="no-print sticky bottom-0 z-20 border-t-2 border-primary/40 bg-card px-4 py-2.5 shadow-[0_-6px_16px_-12px_rgb(0_0_0/0.35)] sm:px-6 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[var(--nav-h)]">
          {formErr && <p role="alert" className="mb-1 text-sm text-bad">{formErr}</p>}
          <p className="truncate text-xs text-muted-foreground"><strong className="text-foreground">{VERB[run.proposal.kind]}{moneyKind ? ` ${money(Number(amount) || 0)}` : ""}</strong>{moneyKind && order ? ` · ${order.id}` : ""} · demo, nothing is sent</p>
          <div className="mt-1.5 flex gap-2">
            <Button className="flex-1 sm:flex-none" onClick={() => decide("approved")} disabled={phase !== "done"}>{OK[run.proposal.kind]} <kbd className="hidden rounded border border-primary-foreground/40 px-1 text-[11px] sm:inline">a</kbd></Button>
            <Button variant="outline" onClick={() => decide("rejected")} disabled={phase !== "done"}>Reject</Button>
          </div>
        </div>
      )}
      </div>

      <aside className="min-w-0 border-t border-border bg-sidebar xl:border-l xl:border-t-0" aria-label="What the agent did">
        <section className="p-4" aria-labelledby="ag-h" aria-live="polite">
          <div className="flex items-center justify-between gap-2"><h3 id="ag-h" className={h3}>What the agent did</h3>
            {run && <Button variant="ghost" size="sm" disabled={busy} onClick={() => void execute()}><Icon name="refresh" size={14} />Run again <kbd className="rounded border border-border px-1 text-[11px]">r</kbd></Button>}</div>
          <p className="mt-0.5 text-xs text-muted-foreground">{live ? `Live model · ${ai.model || ai.provider}` : "Demo agent: keyword rules, no language model"}</p>
          {!run && canApprove && phase === "idle" && <div className="mt-3"><Button onClick={() => void execute()}>Run agent on this ticket</Button></div>}
          {err && <div className="mt-3"><ErrorBox onRetry={() => void execute()}>{err}</ErrorBox></div>}
          {phase === "running" && shown === 0 && <div className="mt-3 space-y-2" aria-busy="true"><div className="skeleton h-9" /><div className="skeleton h-9 w-4/5" /><span className="sr-only">The agent is working</span></div>}
          {run && shown > 0 && (
            <ol className="mt-3" aria-label="Agent steps">
              {run.steps.slice(0, shown).map((st, i) => (
                <li key={st.n} className="rise relative flex gap-3 pb-3 text-sm last:pb-0">
                  {i < Math.min(shown, run.steps.length) - 1 && <span aria-hidden className="absolute bottom-0 left-[13px] top-7 w-px bg-border" />}
                  <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-card", st.ok ? "border-primary/40 text-primary" : "border-bad/50 text-bad")}><ToolIcon tool={st.tool} width={14} height={14} /></span>
                  <div className="min-w-0 pt-0.5"><p className="font-medium">{st.title}{!st.ok && <span className="sr-only"> (no match)</span>}</p><p className="break-words text-[13px] text-muted-foreground">{stepOutput(st, t, s.members.find((m) => m.id === t.decision?.by)?.name)}</p></div>
                </li>
              ))}
            </ol>
          )}
          {run && traced && (
            <div className="mt-4">
              <div className="flex items-baseline justify-between text-xs"><span className="text-muted-foreground">Confidence in the reading</span><span className="tnum font-semibold">{Math.round(run.confidence * 100)}% · {confidenceBand(run.confidence)}</span></div>
              <div className="mt-1"><Meter value={Math.round(run.confidence * 100)} max={100} label="Classifier confidence" /></div>
              {run.confidence < 0.7 && <p className="mt-2"><Badge tone="warn"><Icon name="alert" size={12} />Low confidence: review closely</Badge></p>}
            </div>
          )}
        </section>
        {order && traced && (
          <section className={box} aria-labelledby="or-h"><h3 id="or-h" className={h3}>Order {order.id}</h3>
            <dl className="tnum mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]"><dt className="text-muted-foreground">Item</dt><dd className="text-right">{order.item}</dd><dt className="text-muted-foreground">Total</dt><dd className="text-right">{money(order.total)}</dd><dt className="text-muted-foreground">Status</dt><dd className="text-right capitalize">{order.status}</dd>{order.deliveredOn && <><dt className="text-muted-foreground">Delivered</dt><dd className="text-right">{new Date(`${order.deliveredOn}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</dd></>}</dl>
          </section>
        )}
        <section className={cn(box, "no-print")}>
          <label className="flex items-center justify-between gap-2 text-sm font-semibold">Assignee
            <select value={t.assignee ?? ""} disabled={!canAssign} onChange={(e) => { const v = e.target.value || null; update((x) => addAudit(patchTicket(x, t.id, { assignee: v }), t.id, "assigned", `to ${x.members.find((m) => m.id === v)?.name ?? "nobody"}`)); }} className={cn(select, "font-normal")}>
              <option value="">Unassigned</option>{s.members.filter((m) => m.status === "active").map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
        </section>
        <section className={cn(box, "no-print")} aria-labelledby="n-h">
          <h3 id="n-h" className={h3}>Internal notes</h3>
          {t.notes.length === 0 ? <p className="mt-1 text-xs text-muted-foreground">Never sent to the customer.</p> :
            <ul className="mt-2 space-y-2">{t.notes.map((n, i) => <li key={i} className="rounded-lg bg-card p-2.5 text-sm"><span className="font-medium">{s.members.find((m) => m.id === n.by)?.name}</span> <span className="text-xs text-muted-foreground">· {timeAgo(n.at, now)}</span><p>{n.text}</p></li>)}</ul>}
          <div className="mt-2 flex gap-2"><label className="sr-only" htmlFor="note">Add a note</label><input id="note" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addNote()} placeholder="Add a note…" className={inputCls} maxLength={500} disabled={user.role === "viewer"} /><Button variant="outline" onClick={addNote} disabled={!note.trim() || user.role === "viewer"}>Add</Button></div>
        </section>
        <Timeline s={s} id={t.id} now={now} />
      </aside>

    </article>
  );
}

/** The reply grows with its text, so the sign-off is never hidden behind an inner scroll. */
function ReplyBox({ boxRef, value, readOnly, onChange }: { boxRef: React.RefObject<HTMLTextAreaElement | null>; value: string; readOnly: boolean; onChange: (v: string) => void }) {
  const fit = useCallback(() => { const el = boxRef.current; if (!el) return; el.style.height = "auto"; el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`; }, [boxRef]);
  useLayoutEffect(fit, [fit, value]);
  useEffect(() => {
    const el = boxRef.current; if (!el) return;
    let width = 0;
    const ro = new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; fit(); } });
    ro.observe(el); void document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [boxRef, fit]);
  return <textarea id="reply" ref={boxRef} rows={4} readOnly={readOnly} value={value} onChange={(e) => onChange(e.target.value)} maxLength={MAX_REPLY + 200} className="mt-1 block w-full resize-none overflow-hidden rounded-lg border border-border bg-background p-3 text-sm leading-relaxed" />;
}

function Timeline({ s, id, now }: { s: State; id: string; now: number }) {
  const rows = s.audit.filter((a) => a.ticketId === id).slice(-8).reverse();
  if (!rows.length) return null;
  return (
    <section className="no-print border-t border-border px-4 py-4" aria-labelledby="tl-h">
      <h3 id="tl-h" className="text-sm font-semibold">Activity</h3>
      <ol className="mt-2 space-y-1.5 border-l border-border pl-4">
        {rows.map((a) => <li key={a.id} className="break-words text-xs"><span className="font-medium">{a.event}</span> <span className="text-muted-foreground">· {a.actor} · {timeAgo(a.at, now)}{a.detail ? ` · ${a.detail}` : ""}</span></li>)}
      </ol>
    </section>
  );
}
