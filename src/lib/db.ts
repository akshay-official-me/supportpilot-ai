// Workspace state (v2). Everything the app shows lives here and persists in localStorage.
// Sample data only: "Alder & Finch" is a made-up shop; people are fictional.
import type { ActionKind } from "./data";
import type { Run } from "./agent";

export type Role = "admin" | "agent" | "qa" | "viewer";
export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", agent: "Support rep", qa: "QA reviewer", viewer: "Viewer" };
export type Member = { id: string; name: string; email: string; role: Role; status: "active" | "invited"; lastActive: string };
export type TicketStatus = "open" | "resolved" | "escalated";
export type Channel = "email" | "chat" | "form";
export type Decision = { status: "approved" | "rejected"; at: string; by: string; reply: string; kind: ActionKind; amount?: number; edited: boolean };
export type Note = { at: string; by: string; text: string };
export type TicketRec = {
  id: string; from: string; name: string; subject: string; body: string; channel: Channel; createdAt: string;
  priority: "normal" | "high"; status: TicketStatus; assignee: string | null; tags: string[]; starred?: boolean;
  run?: Run; decision?: Decision; csat?: number; notes: Note[]; resolvedAt?: string; custom?: boolean;
};
export type AuditEntry = { id: number; at: string; ticketId: string; event: string; detail: string; actor: string };
export type Notice = { id: number; at: string; title: string; body: string; href?: string; read: boolean };
export type Macro = { id: string; title: string; body: string; uses: number };
export type Faq = { id: string; q: string; a: string; updatedAt: string };
export type ApiKey = { id: string; name: string; prefix: string; createdAt: string; lastUsed: string | null; scope: "read" | "read-write" };
export type Integration = { id: string; name: string; blurb: string; connected: boolean };
export type Settings = { workspace: string; autoRun: boolean; sound: boolean; digest: boolean };
export type Onboarding = { dismissed: boolean; steps: Record<string, boolean> };

export type State = {
  v: 2; seeded: boolean; clockOrigin: number; me: string | null;
  tickets: Record<string, TicketRec>; order: string[]; audit: AuditEntry[]; notices: Notice[];
  members: Member[]; macros: Macro[]; faq: Faq[]; apiKeys: ApiKey[]; integrations: Integration[];
  settings: Settings; onboarding: Onboarding; nextId: number;
};

export const KEY = "supportpilot:v5";
export const MAX_AUDIT = 800;
/** The sample workspace clock starts here and then runs in real time, so SLA timers and "x ago" make sense. */
export const SAMPLE_START = Date.parse("2026-12-01T09:30:00Z");

export const emptyState = (): State => ({
  v: 2, seeded: false, clockOrigin: 0, me: null, tickets: {}, order: [], audit: [], notices: [], members: [], macros: [], faq: [],
  apiKeys: [], integrations: [], settings: { workspace: "Alder & Finch", autoRun: true, sound: false, digest: true },
  onboarding: { dismissed: false, steps: {} }, nextId: 1,
});

export function parseState(raw: string | null): State {
  if (!raw) return emptyState();
  try {
    const j = JSON.parse(raw);
    if (j?.v !== 2 || typeof j.tickets !== "object" || !Array.isArray(j.order) || !Array.isArray(j.audit)) return emptyState();
    return { ...emptyState(), ...j };
  } catch { return emptyState(); }
}

export const nowMs = (s: Pick<State, "clockOrigin">) => SAMPLE_START + (Date.now() - (s.clockOrigin || Date.now()));
export const nowIso = (s: Pick<State, "clockOrigin">) => new Date(nowMs(s)).toISOString();

export function addAudit(s: State, ticketId: string, event: string, detail: string, actor?: string): State {
  const id = (s.audit[s.audit.length - 1]?.id ?? 0) + 1;
  const who = actor ?? s.members.find((m) => m.id === s.me)?.name ?? "System";
  return { ...s, audit: [...s.audit, { id, at: nowIso(s), ticketId, event, detail: detail.slice(0, 300), actor: who }].slice(-MAX_AUDIT) };
}
export function addNotice(s: State, title: string, body: string, href?: string): State {
  const id = (s.notices[0]?.id ?? 0) + 1;
  return { ...s, notices: [{ id, at: nowIso(s), title, body, href, read: false }, ...s.notices].slice(0, 60) };
}
export const patchTicket = (s: State, id: string, p: Partial<TicketRec>): State =>
  s.tickets[id] ? { ...s, tickets: { ...s.tickets, [id]: { ...s.tickets[id], ...p } } } : s;
export const markStep = (s: State, step: string): State => s.onboarding.steps[step] ? s : { ...s, onboarding: { ...s.onboarding, steps: { ...s.onboarding.steps, [step]: true } } };

export const me = (s: State) => s.members.find((m) => m.id === s.me) ?? null;
export type Action = "approve" | "assign" | "edit-kb" | "manage-team" | "manage-keys" | "reset";
/** Mock role permissions, enforced in the UI. A real product would also enforce them on the server. */
export function can(role: Role | undefined, a: Action): boolean {
  if (!role) return false;
  if (role === "admin") return true;
  if (role === "agent") return a === "approve" || a === "assign" || a === "edit-kb";
  if (role === "qa") return a === "edit-kb";
  return false;
}

export const MAX_REPLY = 2000;
export function validateReply(text: string): string | null {
  if (!text.trim()) return "Reply can't be empty.";
  if (text.length > MAX_REPLY) return `Reply is too long (max ${MAX_REPLY} characters).`;
  return null;
}
export function validateTicket(subject: string, body: string): string | null {
  if (!body.trim()) return "Write the customer's message first.";
  if (body.length > 2000) return "Message is too long (max 2000 characters).";
  if (subject.length > 120) return "Subject is too long (max 120 characters).";
  return null;
}
export function validateRefund(amount: number | undefined, orderTotal: number): string | null {
  if (amount === undefined) return null;
  if (!(amount > 0) || amount > orderTotal) return "Refund must be above $0 and not more than the order total.";
  return null;
}
