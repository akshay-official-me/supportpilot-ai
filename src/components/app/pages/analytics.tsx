"use client";
import { useMemo, useState } from "react";
import { PageHeader, Button, Card } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { DayBars, Fig, HBars, Stat, shortDay } from "@/components/kit/charts";
import { useToast } from "@/components/kit/toast";
import { analyze } from "@/lib/analytics";
import { toCsv } from "@/lib/inbox";
import { download } from "@/lib/download";
import { addAudit, markStep } from "@/lib/db";
import { useWorkspace } from "../workspace";

export function AnalyticsPage() {
  const { s, update } = useWorkspace();
  const toast = useToast();
  const [days, setDays] = useState(14);
  const a = useMemo(() => analyze(s, days), [s, days]);
  const exportCsv = () => {
    download("supportpilot-analytics.csv", toCsv(a.perDay.map((d) => ({ day: d.day, created: d.created, resolved: d.resolved }))), "text/csv");
    update((x) => addAudit(markStep(x, "export"), "—", "analytics exported", `${days} days`)); toast("Exported daily counts as CSV");
  };
  return (
    <>
      <PageHeader title="Analytics" sub={`Tickets opened in the last ${days} days: ${a.total} of ${a.allTime} in this workspace (sample data plus anything you do).`}
        actions={<><label className="sr-only" htmlFor="rng">Date range</label><select id="rng" value={days} onChange={(e) => setDays(Number(e.target.value))} className="min-h-11 rounded-lg border border-border bg-background px-3 text-sm"><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option></select><Button variant="outline" onClick={exportCsv}><Icon name="download" size={16} />Export CSV</Button><Button variant="outline" onClick={() => window.print()}>Print / PDF</Button></>} />
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
        <Stat label="Approved as drafted" value={`${a.automationRate}%`} sub={`${a.oneClick} of ${a.decided} decisions. Rest: ${a.edited} after edit, ${a.handoffs} handed off, ${a.rejected} rejected`} />
        <Stat label="Median time to decision" value={a.medianResponseMin === null ? "–" : a.medianResponseMin >= 60 ? `${(a.medianResponseMin / 60).toFixed(1)} h` : `${a.medianResponseMin} min`} sub="from ticket creation" />
        <Stat label="Refunds approved" value={`$${a.refundTotal}`} sub={`${a.refundCount} refunds, all human-approved`} />
        <Stat label="Cost per ticket" value={`$${a.costPerTicket.toFixed(2)}`} sub={`$${(a.costPerTicket * a.total).toFixed(2)} for ${a.total} tickets: model + 30 s review at $20/h`} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Fig title="Tickets created and resolved" note={`${a.total} created, ${a.resolved} of them resolved.`} table={{ head: ["Day", "Created", "Resolved"], rows: a.perDay.map((d) => [shortDay(d.day), d.created, d.resolved]) }}>
          <DayBars label={`Tickets created and resolved per day, last ${days} days`} aLabel="Created" bLabel="Resolved" data={a.perDay.map((d) => ({ x: d.day, a: d.created, b: d.resolved }))} />
        </Fig>
        <Fig title="What customers ask about" note="Tickets by the agent's classification." table={{ head: ["Intent", "Tickets"], rows: a.byIntent.map((i) => [i.label, i.n]) }}>
          <HBars label="Tickets by intent" rows={a.byIntent.map((i) => ({ label: i.label, n: i.n }))} />
        </Fig>
        <Fig title="How tickets ended" note={`All ${a.total} tickets. Approved as drafted is the number to grow.`} table={{ head: ["Outcome", "Tickets"], rows: a.outcomes.map((o) => [o.label, o.n]) }}>
          <HBars label="Outcomes" rows={a.outcomes} />
        </Fig>
        <Fig title="Why the agent escalated" note={a.escalationReasons.length ? "Policy reasons for hand-offs." : "No escalations yet."} table={{ head: ["Reason", "Tickets"], rows: a.escalationReasons.map((o) => [o.label, o.n]) }}>
          <HBars label="Escalation reasons" rows={a.escalationReasons} />
        </Fig>
      </div>
      <Card className="mt-5">
        <h2 className="font-display text-lg font-semibold">By teammate</h2>
        <div className="relative mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Decisions per teammate, scrollable"><table className="w-full text-left text-sm"><caption className="sr-only">Decisions per teammate</caption><thead><tr className="text-xs text-muted-foreground"><th scope="col" className="py-1">Teammate</th><th scope="col">Decisions</th><th scope="col">Edited drafts</th></tr></thead>
          <tbody>{a.agents.map((g) => <tr key={g.name} className="border-t border-border/60"><th scope="row" className="py-2 font-medium">{g.name}</th><td className="tnum">{g.handled}</td><td className="tnum">{g.edited}</td></tr>)}</tbody></table></div>
        <p className="mt-2 text-xs text-muted-foreground">{a.lowConfidence} runs had confidence below 70%. CSAT {a.csatAvg ? a.csatAvg.toFixed(1) : "–"} from {a.csatN} replies (sample).</p>
      </Card>
    </>
  );
}
