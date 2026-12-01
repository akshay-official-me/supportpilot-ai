import type { ActionKind } from "./data";

export type Decision = { status: "approved" | "rejected"; at: string; reply: string; kind: ActionKind; amount?: number; edited: boolean };
export type AuditEntry = { id: number; at: string; ticketId: string; event: string; detail: string };
export type State = { v: 1; decisions: Record<string, Decision>; audit: AuditEntry[]; onboarded: boolean };
export const KEY = "supportpilot:v1";
export const MAX_AUDIT = 500;
export const emptyState = (): State => ({ v: 1, decisions: {}, audit: [], onboarded: false });

/** Parse stored JSON defensively; anything malformed falls back to empty state. */
export function parseState(raw: string | null): State {
  if (!raw) return emptyState();
  try {
    const j = JSON.parse(raw);
    if (j?.v !== 1 || typeof j.decisions !== "object" || !Array.isArray(j.audit)) return emptyState();
    return { v: 1, decisions: j.decisions ?? {}, audit: j.audit.slice(-MAX_AUDIT), onboarded: !!j.onboarded };
  } catch { return emptyState(); }
}

export function addAudit(s: State, ticketId: string, event: string, detail: string, at = new Date().toISOString()): State {
  const id = (s.audit[s.audit.length - 1]?.id ?? 0) + 1;
  return { ...s, audit: [...s.audit, { id, at, ticketId, event, detail: detail.slice(0, 300) }].slice(-MAX_AUDIT) };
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
