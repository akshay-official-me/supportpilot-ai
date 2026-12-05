// Seeds a believable workspace: 12 open tickets, 28 resolved over the last two weeks, a team, macros, FAQ, notifications.
import { FAQ, ORDERS, TICKETS, type Order } from "./data";
import { heuristicDeps, runAgent } from "./agent";
import { setFaq } from "./tools";
import { SAMPLE_START, addAudit, emptyState, type ApiKey, type Channel, type Decision, type Member, type Macro, type State, type TicketRec } from "./db";

const H = 3_600_000;
const iso = (msBefore: number) => new Date(SAMPLE_START - msBefore).toISOString();

export const MEMBERS: Member[] = [
  { id: "m-priya", name: "Priya Raman", email: "priya.raman@alderfinch.example", role: "admin", status: "active", lastActive: "now" },
  { id: "m-marcus", name: "Marcus Hale", email: "marcus.hale@alderfinch.example", role: "agent", status: "active", lastActive: "2026-12-01T08:52:00Z" },
  { id: "m-elena", name: "Elena Sokolova", email: "elena.sokolova@alderfinch.example", role: "agent", status: "active", lastActive: "2026-12-01T07:40:00Z" },
  { id: "m-tomas", name: "Tomás Vidal", email: "tomas.vidal@alderfinch.example", role: "qa", status: "active", lastActive: "2026-11-30T16:10:00Z" },
  { id: "m-jo", name: "Jo Whitaker", email: "jo.whitaker@alderfinch.example", role: "viewer", status: "invited", lastActive: "never" },
];
export const DEMO_USER = "m-priya";

export const MACROS: Macro[] = [
  { id: "mc-1", title: "Ask for order number", uses: 41, body: "Hi {{name}},\n\nThanks for reaching out. Could you send me your order number (it looks like AF-48210)? Then I can look into this straight away.\n\nBest,\nAlder & Finch Support" },
  { id: "mc-2", title: "Return label sent", uses: 27, body: "Hi {{name}},\n\nI've emailed you a prepaid return label. Once the parcel is scanned at our warehouse your refund goes back to the original payment method within 3–5 business days.\n\nBest,\nAlder & Finch Support" },
  { id: "mc-3", title: "Carrier delay apology", uses: 19, body: "Hi {{name}},\n\nI'm sorry your parcel is late. I've asked the carrier to trace it and will update you within one business day.\n\nBest,\nAlder & Finch Support" },
  { id: "mc-4", title: "Warm hand-off to a senior agent", uses: 12, body: "Hi {{name}},\n\nI've passed your message to a senior team member who will follow up personally within one business day.\n\nBest,\nAlder & Finch Support" },
];

export const API_KEYS: ApiKey[] = [
  { id: "k-1", name: "Shopify webhook relay", prefix: "sp_live_4f9a", createdAt: "2026-11-03T10:00:00Z", lastUsed: "2026-12-01T08:41:00Z", scope: "read-write" },
  { id: "k-2", name: "BI export (read only)", prefix: "sp_live_b27c", createdAt: "2026-11-19T14:20:00Z", lastUsed: null, scope: "read" },
];

const NAMES: Record<string, string> = Object.fromEntries(ORDERS.map((o) => [o.email, o.customer]));
const nameOf = (email: string) => NAMES[email] ?? (email.split("@")[0].replace(/\d+$/, "").replace(/^./, (c) => c.toUpperCase()));

type Kind = "return" | "status" | "damaged" | "cancel";
const REASONS = ["It doesn't suit our space.", "The size isn't right for me.", "I changed my mind after it arrived.", "It's not what I expected from the photos.", "A friend already bought me the same one."];
function body(kind: Kind, o: Order, i: number): { subject: string; body: string } {
  switch (kind) {
    case "return": return { subject: `Return: ${o.item}`, body: `Hi, I'd like to return the ${o.item.toLowerCase()} from order ${o.id}. ${REASONS[i % REASONS.length]} Can I get a refund?` };
    case "status": return { subject: `Where is my ${o.item.toLowerCase()}?`, body: `Hello, I'm checking on order ${o.id} (${o.item}). Is there an update on delivery?` };
    case "damaged": return { subject: `${o.item} arrived damaged`, body: `My ${o.item.toLowerCase()} (${o.id}) arrived damaged: there's a clear defect on one side. I'd like a refund, photos attached.` };
    case "cancel": return { subject: `Please cancel ${o.id}`, body: `I ordered the ${o.item.toLowerCase()} by mistake. Please cancel order ${o.id}.` };
  }
}
const KINDS: Kind[] = ["return", "status", "damaged", "return", "status", "cancel", "return", "damaged"];
const GUEST: [string, string, string][] = [
  ["guest.sam@example.com", "Holiday shipping cut-off?", "How long does shipping usually take? I'd like to order gifts for the holidays."],
  ["guest.rhea@example.com", "Do you ship to the UK?", "Do you ship internationally, for example to the United Kingdom?"],
  ["guest.paul@example.com", "Change my address", "How do I change my delivery address after ordering?"],
  ["guest.nina@example.com", "Payment options", "Which payment methods do you accept? Do you take PayPal?"],
];
const CHANNELS: Channel[] = ["email", "email", "chat", "form", "email", "chat"];

/** Build the full sample workspace. Async only because the agent API is async; it uses the offline rule-based agent. */
export async function seedState(): Promise<State> {
  setFaq(FAQ);
  const base = emptyState();
  const s0: State = {
    ...base, seeded: true, clockOrigin: Date.now(), me: DEMO_USER, members: MEMBERS, macros: MACROS, apiKeys: API_KEYS,
    faq: FAQ.map((f, i) => ({ id: `f-${i + 1}`, ...f, updatedAt: "2026-11-12T10:00:00Z" })),
    integrations: [
      { id: "shopify", name: "Shopify", blurb: "Orders, customers and refunds (sample store, read-only here).", connected: true },
      { id: "gmail", name: "Shared mailbox", blurb: "Forward support@ into the inbox.", connected: true },
      { id: "slack", name: "Slack", blurb: "Post escalations to #support-escalations.", connected: false },
      { id: "webhook", name: "Webhook", blurb: "POST every approved action to your own URL.", connected: false },
    ],
  };
  const tickets: Record<string, TicketRec> = {};
  const order: string[] = [];
  const assignees = [null, "m-marcus", "m-elena", null, "m-marcus", "m-priya"];

  // 1) The 18 labelled tickets: first 12 are open and recent, last 6 are handled.
  for (let i = 0; i < TICKETS.length; i++) {
    const t = TICKETS[i];
    const open = i < 12;
    // Open tickets are fresh: a well-run queue with one ticket close to its first-response target (T-06).
    const age = open ? [0.1, 0.35, 0.6, 0.9, 1.3, 3.4, 1.6, 1.9, 2.2, 2.5, 0.3, 2.8][i] * H : (30 + i * 9) * H;
    tickets[t.id] = { id: t.id, from: t.from, name: nameOf(t.from), subject: t.subject, body: t.body, channel: CHANNELS[i % 6], createdAt: iso(age),
      priority: /lawyer|chargeback|manager/i.test(t.body) ? "high" : "normal", status: "open", assignee: open ? assignees[i % 6] : "m-marcus", tags: [], notes: [] };
    order.push(t.id);
  }
  // 2) History: 22 generated tickets over the previous 13 days (all handled).
  for (let i = 0; i < 22; i++) {
    const id = `H-${String(i + 1).padStart(2, "0")}`;
    const days = 1 + (i * 13) / 22;
    const guest = i % 6 === 5;
    if (guest) {
      const g = GUEST[Math.floor(i / 6) % GUEST.length];
      tickets[id] = { id, from: g[0], name: nameOf(g[0]), subject: g[1], body: g[2], channel: "chat", createdAt: iso(days * 24 * H + (i % 5) * H), priority: "normal", status: "open", assignee: "m-elena", tags: ["faq"], notes: [] };
    } else {
      const o = ORDERS[8 + ((i * 3) % 8)];
      const k = KINDS[i % KINDS.length];
      const b = body(k, o, i);
      tickets[id] = { id, from: o.email, name: o.customer, ...b, channel: CHANNELS[i % 6], createdAt: iso(days * 24 * H + (i % 7) * H), priority: "normal", status: "open", assignee: assignees[(i + 1) % 6] ?? "m-marcus", tags: [], notes: [] };
    }
    order.push(id);
  }
  // Open tickets arrive already worked by the agent, so the first screen shows drafts waiting for a person.
  for (let i = 0; i < 12; i++) {
    const t = tickets[TICKETS[i].id];
    tickets[t.id] = { ...t, run: await runAgent({ id: t.id, from: t.from, subject: t.subject, body: t.body }, heuristicDeps, "demo") };
  }
  // 3) Run the offline agent on the handled tickets and record human decisions.
  let s: State = { ...s0, tickets, order };
  const handled = order.filter((id) => !(id.startsWith("T-") && Number(id.slice(2)) <= 12));
  s = { ...s, tickets: { ...tickets } };
  for (let n = 0; n < handled.length; n++) {
    const id = handled[n];
    const t = tickets[id];
    const run = await runAgent({ id, from: t.from, subject: t.subject, body: t.body }, heuristicDeps, "demo");
    const decidedAt = new Date(Date.parse(t.createdAt) + (8 + (n * 17) % 65) * 60_000).toISOString();
    const escalated = run.proposal.kind === "escalate";
    const rejected = n === 4 && !escalated;
    const edited = n % 5 === 2 && !escalated && !rejected;
    const by = t.assignee ?? "m-marcus";
    const decision: Decision = { status: rejected ? "rejected" : "approved", at: decidedAt, by, kind: run.proposal.kind, amount: run.proposal.amount,
      reply: edited ? run.proposal.reply.replace("Best,", "Thanks for your patience.\n\nBest,") : run.proposal.reply, edited };
    tickets[id] = { ...t, run, decision, status: escalated ? "escalated" : rejected ? "open" : "resolved", resolvedAt: rejected || escalated ? undefined : decidedAt,
      csat: !rejected && !escalated && n % 3 !== 1 ? (n % 7 === 3 ? 3 : n % 11 === 5 ? 2 : n % 2 ? 5 : 4) : undefined };
    if (rejected) tickets[id].tags = ["needs human reply"];
    s = { ...s, tickets: { ...tickets } };
    s = addAuditAt(s, id, decidedAt, `${decision.status} ${decision.kind}`, `${decision.edited ? "reply edited, " : ""}${decision.amount !== undefined ? `$${decision.amount}, ` : ""}${run.orderId ?? "no order"}`, MEMBERS.find((m) => m.id === by)!.name);
  }
  s = { ...s, audit: [...s.audit].sort((a, b) => a.at.localeCompare(b.at)).map((a, i) => ({ ...a, id: i + 1 })) };
  s = addAudit(s, "—", "workspace created", "Sample workspace seeded (made-up data)", "System");
  s.notices = [
    { id: 3, at: iso(0.4 * H), title: "SLA at risk: T-06", body: "“Return candle” has been waiting 3 hours; the 4-hour first-response target is close.", href: "/app/inbox/?t=T-06", read: false },
    { id: 2, at: iso(1.2 * H), title: "Escalation waiting: T-11", body: "A customer mentions a chargeback and a lawyer. A human must reply.", href: "/app/inbox/?t=T-11", read: false },
    { id: 1, at: iso(26 * H), title: "Weekly digest ready", body: "Approval rate, edit rate and CSAT for the last 14 days.", href: "/app/analytics/", read: true },
  ];
  return s;
}

function addAuditAt(s: State, ticketId: string, at: string, event: string, detail: string, actor: string): State {
  return { ...s, audit: [...s.audit, { id: s.audit.length + 1, at, ticketId, event, detail, actor }] };
}


