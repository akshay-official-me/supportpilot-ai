"use client";
import Link from "next/link";
import { useMemo } from "react";
import { analyze } from "@/lib/analytics";
import { filterTickets, defaultFilters, slaOf, timeAgo } from "@/lib/inbox";
import { markStep, me } from "@/lib/db";
import { Badge, Button, Card, Dialog, PageHeader } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { Fig, LineChart, Stat } from "@/components/kit/charts";
import { useWorkspace } from "../workspace";

const STEPS: { id: string; title: string; body: string; href: string; cta: string }[] = [
  { id: "run", title: "Run the agent on a ticket", body: "Open any ticket. The agent shows every tool call, its sources and a confidence score.", href: "/app/inbox/", cta: "Open inbox" },
  { id: "approve", title: "Approve or reject a proposed action", body: "Refunds and cancellations wait for a person. Edit the reply first if you like.", href: "/app/inbox/", cta: "Review a draft" },
  { id: "assign", title: "Assign tickets to a teammate", body: "Select a few tickets and use the bulk Assign menu.", href: "/app/inbox/", cta: "Assign" },
  { id: "kb", title: "Check the knowledge base", body: "Edit an FAQ answer; the agent uses your change on its next run.", href: "/app/knowledge/", cta: "Open knowledge" },
  { id: "export", title: "Export your tickets", body: "Download the current view as a CSV from the inbox or analytics.", href: "/app/analytics/", cta: "Export" },
];

export function OverviewPage() {
  const { s, update, now } = useWorkspace();
  const user = me(s)!;
  const a = useMemo(() => analyze(s), [s]);
  const open = filterTickets(s, defaultFilters());
  const attention = open.filter((t) => ["breached", "risk"].includes(slaOf(t, now).state) || t.priority === "high").slice(0, 5);
  const done = STEPS.filter((x) => s.onboarding.steps[x.id]).length;
  const welcome = !s.onboarding.steps.welcome && !s.onboarding.dismissed;
  const feed = [...s.audit].reverse().slice(0, 6);
  return (
    <>
      <PageHeader title={`Good morning, ${user.name.split(" ")[0]}`} sub={`${s.settings.workspace} · sample workspace. ${open.length} tickets are open and ${a.breached} have missed their first-response target.`} actions={<Link href="/app/inbox/" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"><Icon name="inbox" size={16} />Go to inbox</Link>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open tickets" value={String(open.length)} sub={`${a.escalated} escalated to humans`} />
        <Stat label="SLA breached" value={String(a.breached)} sub="first response overdue" tone={a.breached ? "bad" : "ok"} />
        <Stat label="Approved as drafted" value={`${a.automationRate}%`} sub={`${a.oneClick} of ${a.oneClick + a.edited + a.rejected} reviewed drafts`} />
        <Stat label="CSAT" value={a.csatAvg ? a.csatAvg.toFixed(1) : "–"} sub={`${a.csatN} survey replies (sample)`} />
      </div>

      {!s.onboarding.dismissed && (
        <Card className="mt-5" role="region" aria-label="Getting started">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-xl font-semibold">Getting started <span className="tnum text-base font-normal text-muted-foreground">{done}/{STEPS.length}</span></h2>
            <Button variant="ghost" size="sm" onClick={() => update((x) => ({ ...x, onboarding: { ...x.onboarding, dismissed: true } }))}>Hide checklist</Button></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden><div className="h-full rounded-full bg-primary" style={{ width: `${(done / STEPS.length) * 100}%`, transition: "width 220ms ease" }} /></div>
          <ol className="mt-3 divide-y divide-border">
            {STEPS.map((st) => { const ok = !!s.onboarding.steps[st.id]; return (
              <li key={st.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${ok ? "border-ok bg-ok-bg text-ok" : "border-border"}`} aria-hidden>{ok && <Icon name="check" size={14} />}</span>
                <div className="min-w-0 flex-1"><p className={`text-sm font-medium ${ok ? "text-muted-foreground line-through" : ""}`}>{st.title}<span className="sr-only">{ok ? " (done)" : ""}</span></p><p className="text-xs text-muted-foreground">{st.body}</p></div>
                {!ok && <Link href={st.href} className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-[13px] hover:bg-muted">{st.cta}</Link>}
              </li>
            ); })}
          </ol>
        </Card>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Fig title="Tickets per day" note={`${a.perDay.reduce((x, d) => x + d.created, 0)} tickets in 14 days; ${a.perDay.reduce((x, d) => x + d.resolved, 0)} resolved.`}
          table={{ head: ["Day", "Created", "Resolved"], rows: a.perDay.map((d) => [d.day, d.created, d.resolved]) }}>
          <LineChart label={`Line chart of tickets created and resolved per day over 14 days. Today ${a.perDay.at(-1)?.created} created.`} aLabel="Created" bLabel="Resolved" data={a.perDay.map((d) => ({ x: d.day, a: d.created, b: d.resolved }))} />
        </Fig>
        <Card>
          <h2 className="font-display text-lg font-semibold">Needs attention</h2>
          {attention.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nothing is overdue and nothing is marked high priority.</p> :
            <ul className="mt-2 divide-y divide-border">{attention.map((t) => { const sl = slaOf(t, now); return (
              <li key={t.id}><Link href={`/app/inbox/?t=${t.id}`} className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm hover:underline"><span className="min-w-0"><span className="block truncate font-medium">{t.subject}</span><span className="block text-xs text-muted-foreground">{t.id} · {t.name}</span></span><Badge tone={sl.state === "breached" ? "bad" : t.priority === "high" ? "bad" : "warn"}>{t.priority === "high" && sl.state !== "breached" ? "High priority" : sl.label}</Badge></Link></li>
            ); })}</ul>}
        </Card>
      </div>
      <Card className="mt-5">
        <div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Recent activity</h2><Link href="/app/audit/" className="text-sm text-accent underline">Full audit log</Link></div>
        <ul className="mt-2 divide-y divide-border">{feed.map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span><span className="font-medium">{e.event}</span> <span className="text-muted-foreground">· {e.ticketId} · {e.actor}</span></span><span className="text-xs text-muted-foreground">{timeAgo(e.at, now)}</span></li>)}</ul>
      </Card>

      <Dialog open={welcome} onClose={() => update((x) => markStep(x, "welcome"))} title={`Welcome, ${user.name.split(" ")[0]}`}>
        <p className="text-sm text-muted-foreground">This is a sample workspace for a made-up shop. The agent drafts, policy code decides refunds, and you approve. Three things to try:</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm"><li>Open a ticket in the Inbox and watch the agent work.</li><li>Press <kbd className="rounded border border-border px-1">⌘K</kbd> to jump anywhere.</li><li>Check Analytics and the Audit log after you approve something.</li></ol>
        <div className="mt-4 flex justify-end"><Button onClick={() => update((x) => markStep(x, "welcome"))}>Start exploring</Button></div>
      </Dialog>
    </>
  );
}
