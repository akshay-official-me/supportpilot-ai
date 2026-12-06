import { INTENT_LABEL } from "./data";
import { nowMs, type State, type TicketRec } from "./db";

export type View = "open" | "mine" | "unassigned" | "sla" | "escalated" | "resolved" | "all";
export const VIEWS: { id: View; label: string }[] = [
  { id: "open", label: "Open" }, { id: "mine", label: "Mine" }, { id: "unassigned", label: "Unassigned" },
  { id: "sla", label: "SLA at risk" }, { id: "escalated", label: "Escalated" }, { id: "resolved", label: "Resolved" }, { id: "all", label: "All" },
];
export type Sort = "newest" | "oldest" | "sla" | "priority";
export const SORTS: { id: Sort; label: string }[] = [{ id: "sla", label: "Reply due soonest" }, { id: "newest", label: "Newest first" }, { id: "oldest", label: "Oldest first" }, { id: "priority", label: "Priority" }];

/** First-response target: 1 hour for high priority, 4 hours otherwise. */
export const slaTargetMs = (t: TicketRec) => (t.priority === "high" ? 1 : 4) * 3_600_000;
export const slaDueMs = (t: TicketRec) => Date.parse(t.createdAt) + slaTargetMs(t);
const waiting = (t: TicketRec) => t.status === "open" && !t.decision;
/** The drafting step's result follows the human decision, so the trace never says "waiting" after one. */
export function stepOutput(step: { tool: string; output: string }, t: TicketRec, who = "a reviewer") {
  if (step.tool !== "draft_reply" || !t.decision) return step.output;
  return t.decision.status === "approved" ? `Approved by ${who}${t.decision.edited ? " after an edit" : ""} (simulated: nothing sent)` : `Rejected by ${who}. A person needs to write the reply`;
}
export type Sla = { state: "ok" | "risk" | "breached" | "done"; label: string };
export function slaOf(t: TicketRec, now: number): Sla {
  if (t.status !== "open" || t.decision) return { state: "done", label: "Answered" };
  const left = slaDueMs(t) - now;
  const fmt = (ms: number) => { const m = Math.round(Math.abs(ms) / 60000); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
  if (left < 0) return { state: "breached", label: `Breached ${fmt(left)} ago` };
  if (left < 3_600_000) return { state: "risk", label: `Due in ${fmt(left)}` };
  return { state: "ok", label: `Due in ${fmt(left)}` };
}

export type Filters = { view: View; q: string; sort: Sort; assignee: string; intent: string };
export const defaultFilters = (): Filters => ({ view: "open", q: "", sort: "sla", assignee: "all", intent: "all" });

export function filterTickets(s: State, f: Filters): TicketRec[] {
  const now = nowMs(s);
  const q = f.q.trim().toLowerCase();
  let list = s.order.map((id) => s.tickets[id]).filter(Boolean);
  list = list.filter((t) => {
    if (f.view === "open" && t.status !== "open") return false;
    if (f.view === "mine" && !(t.status === "open" && t.assignee === s.me)) return false;
    if (f.view === "unassigned" && !(t.status === "open" && !t.assignee)) return false;
    if (f.view === "sla" && !(slaOf(t, now).state === "risk" || slaOf(t, now).state === "breached")) return false;
    if (f.view === "escalated" && t.status !== "escalated") return false;
    if (f.view === "resolved" && t.status !== "resolved") return false;
    if (f.assignee !== "all" && (f.assignee === "none" ? t.assignee : t.assignee !== f.assignee)) return false;
    if (f.intent !== "all" && t.run?.intent !== f.intent) return false;
    if (q && !`${t.id} ${t.subject} ${t.body} ${t.name} ${t.from} ${t.tags.join(" ")} ${t.run ? INTENT_LABEL[t.run.intent] : ""}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const by: Record<Sort, (a: TicketRec, b: TicketRec) => number> = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
    // Tickets still waiting for a reply come first, by due time; answered ones follow, newest first.
    sla: (a, b) => { const x = waiting(a), y = waiting(b); return x && y ? slaDueMs(a) - slaDueMs(b) : x !== y ? (x ? -1 : 1) : b.createdAt.localeCompare(a.createdAt); },
    priority: (a, b) => (b.priority === "high" ? 1 : 0) - (a.priority === "high" ? 1 : 0) || b.createdAt.localeCompare(a.createdAt),
  };
  return list.sort(by[f.sort]);
}

export function viewCounts(s: State): Record<View, number> {
  const out = {} as Record<View, number>;
  for (const v of VIEWS) out[v.id] = filterTickets(s, { ...defaultFilters(), view: v.id }).length;
  return out;
}

const csvCell = (v: unknown) => { const t = String(v ?? ""); return /^[=+\-@]/.test(t) ? `'${t}` : t; };
const csvQuote = (v: unknown) => `"${csvCell(v).replace(/"/g, '""')}"`;
/** CSV export. Cells starting with = + - @ are prefixed with ' so spreadsheets never run them as formulas. */
export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  return [cols.join(","), ...rows.map((r) => cols.map((c) => csvQuote(r[c])).join(","))].join("\n");
}
export const ticketRows = (s: State, list: TicketRec[]) => list.map((t) => ({
  id: t.id, created: t.createdAt, customer: t.name, email: t.from, subject: t.subject, status: t.status, priority: t.priority,
  assignee: s.members.find((m) => m.id === t.assignee)?.name ?? "", intent: t.run ? INTENT_LABEL[t.run.intent] : "",
  proposed: t.run?.proposal.kind ?? "", decision: t.decision?.status ?? "", amount: t.decision?.amount ?? "", csat: t.csat ?? "",
}));

export const timeAgo = (iso: string, now: number) => {
  const m = Math.round((now - Date.parse(iso)) / 60000);
  if (m < 1) return "just now"; if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24); return `${d}d ago`;
};
