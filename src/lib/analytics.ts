import { INTENT_LABEL, type Intent } from "./data";
import { SAMPLE_START, nowMs, type State } from "./db";
import { slaOf } from "./inbox";

const DAY = 86_400_000;
export type Analytics = {
  total: number; open: number; resolved: number; escalated: number; oneClick: number; edited: number; rejected: number;
  automationRate: number; csatAvg: number | null; csatN: number; refundTotal: number; refundCount: number; breached: number; medianResponseMin: number | null;
  perDay: { day: string; created: number; resolved: number }[]; byIntent: { intent: Intent; label: string; n: number }[];
  outcomes: { label: string; n: number }[]; escalationReasons: { label: string; n: number }[]; lowConfidence: number;
  costPerTicket: number; agents: { name: string; handled: number; edited: number }[];
};
const LLM_COST = (3000 / 1e6) * 0.15 + (400 / 1e6) * 0.6; // $ per AI-drafted ticket (same assumption as the cost page)
const REVIEW = (0.5 / 60) * 20; // 30 s human review at $20/h

export function analyze(s: State, days = 14): Analytics {
  const now = nowMs(s);
  const list = s.order.map((id) => s.tickets[id]).filter(Boolean);
  const decided = list.filter((t) => t.decision);
  const resolved = list.filter((t) => t.status === "resolved");
  const oneClick = decided.filter((t) => t.decision!.status === "approved" && !t.decision!.edited && t.status === "resolved").length;
  const edited = decided.filter((t) => t.decision!.edited).length;
  const rejected = decided.filter((t) => t.decision!.status === "rejected").length;
  const csat = list.filter((t) => t.csat);
  const refunds = decided.filter((t) => t.decision!.status === "approved" && t.decision!.kind === "refund" && t.decision!.amount);
  const perDay: Analytics["perDay"] = [];
  const end = Math.floor(now / DAY) * DAY;
  for (let i = days - 1; i >= 0; i--) {
    const d0 = end - i * DAY, key = new Date(d0).toISOString().slice(0, 10);
    perDay.push({ day: key, created: list.filter((t) => Date.parse(t.createdAt) >= d0 && Date.parse(t.createdAt) < d0 + DAY).length,
      resolved: list.filter((t) => t.resolvedAt && Date.parse(t.resolvedAt) >= d0 && Date.parse(t.resolvedAt) < d0 + DAY).length });
  }
  const im = new Map<Intent, number>();
  list.forEach((t) => t.run && im.set(t.run.intent, (im.get(t.run.intent) ?? 0) + 1));
  const reasons = new Map<string, number>();
  list.filter((t) => t.status === "escalated").forEach((t) => { const r = t.run?.steps.find((x) => x.tool === "check_policy")?.output.split("[").pop()?.replace("]", "") ?? "other"; reasons.set(r, (reasons.get(r) ?? 0) + 1); });
  const resp = decided.map((t) => (Date.parse(t.decision!.at) - Date.parse(t.createdAt)) / 60000).sort((a, b) => a - b);
  const agentMap = new Map<string, { handled: number; edited: number }>();
  decided.forEach((t) => { const n = s.members.find((m) => m.id === t.decision!.by)?.name ?? "Unknown"; const a = agentMap.get(n) ?? { handled: 0, edited: 0 }; a.handled++; if (t.decision!.edited) a.edited++; agentMap.set(n, a); });
  return {
    total: list.length, open: list.filter((t) => t.status === "open").length, resolved: resolved.length, escalated: list.filter((t) => t.status === "escalated").length,
    oneClick, edited, rejected, automationRate: decided.length ? Math.round((oneClick / decided.length) * 100) : 0,
    csatAvg: csat.length ? csat.reduce((a, t) => a + t.csat!, 0) / csat.length : null, csatN: csat.length,
    refundTotal: refunds.reduce((a, t) => a + (t.decision!.amount ?? 0), 0), refundCount: refunds.length,
    breached: list.filter((t) => slaOf(t, now).state === "breached").length, medianResponseMin: resp.length ? Math.round(resp[Math.floor(resp.length / 2)]) : null,
    perDay, byIntent: [...im].map(([intent, n]) => ({ intent, label: INTENT_LABEL[intent], n })).sort((a, b) => b.n - a.n),
    outcomes: [{ label: "Approved as drafted", n: oneClick }, { label: "Approved after edit", n: decided.filter((t) => t.decision!.status === "approved" && t.decision!.edited).length },
      { label: "Escalated to a human", n: list.filter((t) => t.status === "escalated").length }, { label: "Draft rejected", n: rejected }],
    escalationReasons: [...reasons].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n),
    lowConfidence: list.filter((t) => t.run && t.run.confidence < 0.7).length,
    costPerTicket: LLM_COST + REVIEW, agents: [...agentMap].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.handled - a.handled),
  };
}
export const SAMPLE_DAY = new Date(SAMPLE_START).toISOString().slice(0, 10);
