"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INTENT_LABEL, INTENTS } from "@/lib/data";
import { addAudit, can, markStep, me, nowIso, validateTicket, type Channel, type TicketRec } from "@/lib/db";
import { SORTS, VIEWS, defaultFilters, filterTickets, slaOf, ticketRows, timeAgo, toCsv, viewCounts, type Filters, type Sort, type View } from "@/lib/inbox";
import { cn } from "@/lib/cn";
import { Badge, Button, Dialog, Empty, Field, inputCls } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { useToast } from "@/components/kit/toast";
import { useWorkspace } from "./workspace";
import { TicketDetail } from "./ticket-detail";
import { download } from "@/lib/download";
import { money } from "@/lib/tools";
import { TourPill } from "./tour";

export function InboxPage() {
  const { s, update } = useWorkspace();
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const selId = params.get("t");
  const [f, setF] = useState<Filters>(defaultFilters());
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [newOpen, setNewOpen] = useState(params.get("new") === "1");
  const searchRef = useRef<HTMLInputElement>(null);
  const user = me(s)!;
  const list = useMemo(() => filterTickets(s, f), [s, f]);
  const counts = useMemo(() => viewCounts(s), [s]);
  const path = usePathname();
  const [filtersOpen, setFiltersOpen] = useState(false);
  // On wide screens the newest ticket is already open; captured once so it doesn't jump after a decision.
  const [firstId] = useState(() => filterTickets(s, defaultFilters())[0]?.id);
  const sel = selId ? s.tickets[selId] : firstId ? s.tickets[firstId] : undefined;
  const select = useCallback((id: string | null) => router.replace(id ? `${path}?t=${id}` : path, { scroll: !!id }), [router, path]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (params.get("new") === "1") setNewOpen(true); }, [params]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "/") { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "j" || e.key === "k") {
        const i = list.findIndex((t) => t.id === sel?.id);
        const next = list[e.key === "j" ? Math.min(list.length - 1, i + 1) : Math.max(0, i - 1)];
        if (next) select(next.id);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [list, sel?.id, select]);

  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOn = list.length > 0 && list.every((t) => picked.has(t.id));
  const chosen = list.filter((t) => picked.has(t.id));
  const bulkAssign = (v: string) => {
    if (!v || !can(user.role, "assign")) return;
    const to = v === "none" ? null : v;
    update((x) => { let n = x; chosen.forEach((t) => { n = addAudit({ ...n, tickets: { ...n.tickets, [t.id]: { ...n.tickets[t.id], assignee: to } } }, t.id, "assigned", `bulk, to ${x.members.find((m) => m.id === to)?.name ?? "nobody"}`); }); return markStep(n, "assign"); });
    toast(`${chosen.length} ticket${chosen.length > 1 ? "s" : ""} assigned`); setPicked(new Set());
  };
  const bulkClose = () => {
    if (!can(user.role, "approve")) return;
    const prev = chosen.map((t) => t);
    update((x) => { let n = x; chosen.forEach((t) => { n = addAudit({ ...n, tickets: { ...n.tickets, [t.id]: { ...n.tickets[t.id], status: "resolved", resolvedAt: nowIso(x), tags: [...new Set([...t.tags, "closed without reply"])] } } }, t.id, "closed", "bulk, closed without a reply"); }); return n; });
    toast(`${chosen.length} closed without a reply`, { undo: () => update((x) => { let n = x; prev.forEach((t) => { n = addAudit({ ...n, tickets: { ...n.tickets, [t.id]: t } }, t.id, "close undone", "bulk undo"); }); return n; }) });
    setPicked(new Set());
  };
  const exportCsv = () => { const rows = ticketRows(s, chosen.length ? chosen : list); download(`supportpilot-tickets-${rows.length}.csv`, toCsv(rows), "text/csv"); update((x) => markStep(addAudit(x, "—", "export", `${rows.length} tickets to CSV`), "export")); toast(`Exported ${rows.length} tickets to CSV`); };

  const view = VIEWS.find((v) => v.id === f.view)!;
  const extra = [f.sort !== "newest" && SORTS.find((o) => o.id === f.sort)!.label, f.assignee !== "all" && (s.members.find((m) => m.id === f.assignee)?.name ?? "Unassigned"), f.intent !== "all" && INTENT_LABEL[f.intent as keyof typeof INTENT_LABEL]].filter(Boolean) as string[];
  const sm = "min-h-11 w-full rounded-lg border border-border bg-background px-2 text-sm";
  const listPane = (
    <section aria-label="Ticket list" className={cn("flex min-w-0 flex-col border-border bg-card lg:min-h-0 lg:border-r", selId && "hidden lg:flex")}>
      <div className="space-y-2 border-b border-border p-3">
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate font-display text-2xl font-semibold" aria-hidden>{view.label} <span className="tnum text-muted-foreground">{list.length}</span></p>
          <TourPill />
          <Button size="sm" onClick={() => setNewOpen(true)} aria-label="New ticket"><Icon name="plus" size={16} />New</Button>
        </div>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1"><Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input ref={searchRef} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Search tickets" placeholder="Search tickets ( / )" className={cn(inputCls, "pl-9")} /></div>
          <Button variant="outline" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} aria-controls="inbox-filters">Filters{extra.length > 0 && <span className="tnum rounded-full bg-accent px-1.5 text-[11px] text-background">{extra.length}</span>}</Button>
        </div>
        {filtersOpen && (
          <div id="inbox-filters" className="rise space-y-2 rounded-lg border border-border bg-background p-2.5" onKeyDown={(e) => e.key === "Escape" && setFiltersOpen(false)}>
            <div role="group" aria-label="View" className="flex flex-wrap gap-1.5">
              {VIEWS.map((v) => (
                <button key={v.id} aria-pressed={f.view === v.id} onClick={() => { setF({ ...f, view: v.id as View }); setPicked(new Set()); }}
                  className={cn("min-h-9 rounded-full border px-3 text-[13px]", f.view === v.id ? "border-primary bg-primary/12 font-semibold text-primary" : "border-border bg-card hover:bg-muted")}>{v.label} <span className="tnum text-muted-foreground">{counts[v.id]}</span></button>
              ))}
            </div>
            <select aria-label="Sort tickets" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value as Sort })} className={sm}>{SORTS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
            <select aria-label="Filter by assignee" value={f.assignee} onChange={(e) => setF({ ...f, assignee: e.target.value })} className={sm}>
              <option value="all">Anyone</option><option value="none">Unassigned</option>{s.members.filter((m) => m.status === "active").map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
            <select aria-label="Filter by intent" value={f.intent} onChange={(e) => setF({ ...f, intent: e.target.value })} className={sm}>
              <option value="all">Any intent</option>{INTENTS.map((i) => <option key={i} value={i}>{INTENT_LABEL[i]}</option>)}</select>
          </div>
        )}
        {(extra.length > 0 || f.view !== "open") && <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{[view.label, ...extra].join(" · ")}<button className="min-h-9 underline" onClick={() => setF(defaultFilters())}>Clear</button></p>}
        <div className="flex min-h-9 flex-wrap items-center gap-2 text-[13px]">
          <label className="flex min-h-9 items-center gap-2 pl-1"><input type="checkbox" className="h-4 w-4" checked={allOn} onChange={() => setPicked(allOn ? new Set() : new Set(list.map((t) => t.id)))} />{chosen.length ? `${chosen.length} selected` : "Select all"}</label>
          <div className="ml-auto flex flex-wrap gap-1.5">
            {chosen.length > 0 && <>
              <select aria-label="Assign selected tickets" value="" disabled={!can(user.role, "assign")} onChange={(e) => bulkAssign(e.target.value)} className="min-h-9 rounded-lg border border-border bg-background px-2 text-[13px]"><option value="">Assign to…</option><option value="none">Unassigned</option>{s.members.filter((m) => m.status === "active").map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              <Button size="sm" variant="outline" onClick={bulkClose} disabled={!can(user.role, "approve")}>Close</Button></>}
            <Button size="sm" variant="ghost" onClick={exportCsv} disabled={!list.length}><Icon name="download" size={14} />CSV</Button>
          </div>
        </div>
      </div>
      <ul className="divide-y divide-border lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        {list.length === 0 && <li className="p-3"><Empty title="Nothing here" body={f.q ? "No ticket matches your search. Try a customer name or order number." : "This view is empty. Try another view."} action={<Button variant="outline" onClick={() => setF(defaultFilters())}>Reset filters</Button>} /></li>}
        {list.map((t) => <Row key={t.id} t={t} active={t.id === sel?.id} checked={picked.has(t.id)} onCheck={() => toggle(t.id)} onOpen={() => select(t.id)} />)}
      </ul>
    </section>
  );

  return (
    <>
      <h1 className="sr-only">Inbox</h1>
      <div className="lg:grid lg:h-full lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
        {listPane}
        <div className={cn("min-w-0 lg:min-h-0 lg:overflow-y-auto", !selId && "hidden lg:block")} tabIndex={0} role="region" aria-label="Open ticket">
          {sel ? <TicketDetail key={sel.id} ticket={sel} onBack={() => select(null)} /> : <div className="p-6"><Empty title="No open tickets" body="Create a ticket, or change the view in Filters." /></div>}
        </div>
      </div>
      <NewTicket open={newOpen} onClose={() => { setNewOpen(false); if (params.get("new")) router.replace(path); }} onCreated={(id) => { setNewOpen(false); router.replace(`${path}?t=${id}`); }} />
    </>
  );
}

const initials = (n: string) => n.split(" ").map((w) => w[0]?.toUpperCase()).join("").slice(0, 2);

function Row({ t, active, checked, onCheck, onOpen }: { t: TicketRec; active: boolean; checked: boolean; onCheck: () => void; onOpen: () => void }) {
  const { s, now } = useWorkspace();
  const sla = slaOf(t, now);
  const who = s.members.find((m) => m.id === t.assignee);
  const p = t.run?.proposal;
  const next = t.status === "resolved" ? "Resolved" : t.status === "escalated" ? "With a person" : !p ? "Not read yet" : t.decision ? "Needs a human reply"
    : p.kind === "refund" ? `Refund ${money(p.amount ?? 0)}` : p.kind === "cancel" ? "Cancellation" : p.kind === "escalate" ? "Hand off" : "Reply ready";
  const tone = t.status === "resolved" ? "ok" : p?.kind === "refund" || p?.kind === "cancel" ? "accent" : p?.kind === "escalate" || t.status === "escalated" ? "warn" : "neutral";
  return (
    <li className={cn("flex items-start gap-1 border-l-[3px] py-2 pl-1 pr-3", active ? "border-l-primary bg-primary/10" : "border-l-transparent hover:bg-muted/60")}>
      <label className="flex min-h-11 min-w-9 items-center justify-center"><input type="checkbox" className="h-4 w-4" checked={checked} onChange={onCheck} aria-label={`Select ${t.id} ${t.subject}`} /></label>
      <button onClick={onOpen} aria-current={active ? "true" : undefined} className="min-w-0 flex-1 text-left">
        <span className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground"><span className="truncate">{t.name}</span><span className="tnum shrink-0">{timeAgo(t.createdAt, now)}</span></span>
        <span className="block truncate text-sm font-semibold">{t.subject}</span>
        <span className="block truncate text-[13px] text-muted-foreground">{t.body}</span>
        <span className="mt-1 flex items-center gap-1.5">
          <Badge tone={tone}>{next}</Badge>
          {sla.state === "breached" && <Badge tone="bad"><Icon name="clock" size={11} />Overdue</Badge>}
          {sla.state === "risk" && <Badge tone="warn"><Icon name="clock" size={11} />{sla.label}</Badge>}
          {t.priority === "high" && <Badge tone="bad">High</Badge>}
          {who && <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[10px] font-semibold" title={who.name}><span aria-hidden>{initials(who.name)}</span><span className="sr-only">Assigned to {who.name}</span></span>}
        </span>
      </button>
    </li>
  );
}

function NewTicket({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { s, update } = useWorkspace();
  const [f, setF] = useState({ email: "", subject: "", body: "", channel: "email" as Channel });
  const [err, setErr] = useState<string | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = validateTicket(f.subject, f.body);
    if (bad) { setErr(bad); return; }
    const id = `C-${s.nextId}`;
    const from = f.email.trim().toLowerCase() || "guest@example.com";
    const t: TicketRec = { id, from, name: s.tickets[Object.keys(s.tickets).find((k) => s.tickets[k].from === from) ?? ""]?.name ?? from.split("@")[0], subject: f.subject.trim() || "(no subject)", body: f.body.trim(), channel: f.channel, createdAt: nowIso(s), priority: "normal", status: "open", assignee: null, tags: [], notes: [], custom: true };
    update((x) => markStep(addAudit({ ...x, tickets: { ...x.tickets, [id]: t }, order: [id, ...x.order], nextId: x.nextId + 1 }, id, "ticket created", `via ${f.channel}`), "ticket"));
    setF({ email: "", subject: "", body: "", channel: "email" }); setErr(null); onCreated(id);
  };
  return (
    <Dialog open={open} onClose={onClose} title="New ticket" wide>
      <form onSubmit={submit} noValidate className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customer email (optional)" hint="Try maya.chen@example.com to match a sample order."><input type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={120} /></Field>
          <Field label="Channel"><select className={inputCls} value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value as Channel })}><option value="email">Email</option><option value="chat">Chat</option><option value="form">Contact form</option></select></Field>
        </div>
        <Field label="Subject"><input className={inputCls} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} maxLength={120} /></Field>
        <Field label={`Message (${f.body.length}/2000)`} hint="Include an order number like AF-48201 for the best match. Text never leaves your browser in demo mode."><textarea rows={5} className={cn(inputCls, "py-2")} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} maxLength={2000} /></Field>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit">Create ticket</Button></div>
      </form>
    </Dialog>
  );
}
