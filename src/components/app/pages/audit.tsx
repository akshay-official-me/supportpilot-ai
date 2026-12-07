"use client";
import { useMemo, useState } from "react";
import { PageHeader, Button, Empty, inputCls } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { toCsv } from "@/lib/inbox";
import { detailLabel, eventLabel, niceStamp } from "@/lib/audit-labels";
import { download } from "@/lib/download";
import { useToast } from "@/components/kit/toast";
import { useWorkspace } from "../workspace";

export function AuditPage() {
  const { s } = useWorkspace();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [actor, setActor] = useState("all");
  const [page, setPage] = useState(0);
  const rows = useMemo(() => [...s.audit].reverse().filter((a) => (actor === "all" || a.actor === actor) && (!q || `${a.ticketId} ${eventLabel(a.event)} ${detailLabel(a.event, a.detail)} ${a.actor}`.toLowerCase().includes(q.toLowerCase()))), [s.audit, q, actor]);
  const per = 25, pages = Math.max(1, Math.ceil(rows.length / per)), cur = Math.min(page, pages - 1);
  const shown = rows.slice(cur * per, cur * per + per);
  const actors = [...new Set(s.audit.map((a) => a.actor))];
  return (
    <>
      <PageHeader title="Audit log" sub="Every AI draft, approval, edit, assignment and export, with who did it. Stored in this browser; a real deployment would write it to an append-only table."
        actions={<Button variant="outline" onClick={() => { download("supportpilot-audit.csv", toCsv(rows.map((a) => ({ time: a.at, ticket: a.ticketId, event: eventLabel(a.event), detail: detailLabel(a.event, a.detail), actor: a.actor }))), "text/csv"); toast(`Exported ${rows.length} audit entries`); }}><Icon name="download" size={16} />Export CSV</Button>} />
      <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,24rem)_14rem]">
        <input aria-label="Search the audit log" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search events, tickets, people" className={inputCls} />
        <select aria-label="Filter by person" value={actor} onChange={(e) => { setActor(e.target.value); setPage(0); }} className={inputCls}><option value="all">Everyone</option>{actors.map((a) => <option key={a}>{a}</option>)}</select>
      </div>
      {rows.length === 0 ? <Empty title="No matching events" body="Try clearing the search or the person filter." /> : (
        <>
          <ul aria-label="Audit log, newest first" className="divide-y divide-border rounded-xl border border-border bg-card lg:hidden">
            {shown.map((a) => (
              <li key={a.id} className="break-words px-4 py-3 text-sm">
                <p className="flex items-baseline justify-between gap-3"><span className="font-semibold">{eventLabel(a.event)}</span>{a.ticketId !== "—" && <span className="shrink-0 text-xs text-muted-foreground">{a.ticketId}</span>}</p>
                <p className="mt-0.5 text-muted-foreground">{detailLabel(a.event, a.detail)}</p>
                <p className="tnum mt-1 text-xs text-muted-foreground">{a.actor} · {niceStamp(a.at)} UTC</p>
              </li>
            ))}
          </ul>
          <div className="relative hidden overflow-x-auto rounded-xl border border-border bg-card lg:block" tabIndex={0} role="region" aria-label="Audit log table, scrollable">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Audit log, newest first</caption>
              <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="px-4 py-2.5">Time (UTC)</th><th scope="col" className="pr-4">Ticket</th><th scope="col" className="pr-4">Event</th><th scope="col" className="pr-4">Detail</th><th scope="col" className="pr-4">Who</th></tr></thead>
              <tbody>{shown.map((a) => (
                <tr key={a.id} className="border-b border-border/60 align-baseline"><td className="tnum whitespace-nowrap px-4 py-2 text-[13px]">{niceStamp(a.at)}</td><td className="whitespace-nowrap py-2 pr-4">{a.ticketId}</td><td className="py-2 pr-4 font-medium">{eventLabel(a.event)}</td><td className="py-2 pr-4 text-muted-foreground">{detailLabel(a.event, a.detail)}</td><td className="py-2 pr-4">{a.actor}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}
      <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground"><span className="tnum">{rows.length} events</span>
        <span className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Previous</Button><span className="tnum">Page {cur + 1} of {pages}</span><Button size="sm" variant="outline" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Next</Button></span></div>
    </>
  );
}
