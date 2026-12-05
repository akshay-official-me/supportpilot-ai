import { INTENTS, INTENT_LABEL, type ActionKind, type Intent, type Order, type Ticket } from "./data";
import { ORDER_ID_RE, checkPolicy, lookupOrder, money, searchFaq, templateReply, type DraftCtx, type PolicyResult } from "./tools";

export type Source = "heuristic" | "rules" | "llm";
export type ToolName = "classify_intent" | "lookup_order" | "search_faq" | "check_policy" | "draft_reply" | "escalate";
export type Step = { n: number; tool: ToolName; title: string; rule?: string; input: string; output: string; source: Source; ok: boolean };
export type Proposal = { kind: ActionKind; amount?: number; reply: string; reason: string };
export type Run = { ticketId: string; mode: "demo" | "live"; intent: Intent; confidence: number; orderId: string | null; steps: Step[]; proposal: Proposal; error?: string };

export type Classification = { intent: Intent; orderId: string | null; confidence: number; source: Source };
export type Deps = {
  classify: (t: Ticket) => Promise<Classification>;
  draft: (c: DraftCtx, t: Ticket) => Promise<{ text: string; source: Source }>;
};

const RX: [Intent, RegExp][] = [
  ["escalate", /lawyer|attorney|legal|chargeback|sue\b|fraud|police|manager|supervisor|human/i],
  ["damaged_item", /broken|cracked?|damaged|defective|shattered|wrong (item|thing|size|colou?r)|does not close|doesn'?t work|not working/i],
  ["cancel_order", /cancel/i],
  ["return_refund", /return|refund|send (it |them )?back|money back/i],
  ["order_status", /where|status|track|hasn'?t (arrived|shown)|not arrived|late\b|delay|update|when will|due /i],
  ["policy_question", /ship|international|payment|pay\b|address|how long|do you/i],
];

/** Rule-based classifier used in demo mode. Not an LLM: keyword rules in priority order. */
export function heuristicClassify(t: Ticket): Classification {
  const text = `${t.subject} ${t.body}`;
  const hits = RX.filter(([, r]) => r.test(text)).map(([i]) => i);
  const m = text.match(ORDER_ID_RE);
  const orderId = m ? m[0].toUpperCase() : null;
  if (!hits.length) return { intent: "escalate", orderId, confidence: 0.3, source: "heuristic" };
  return { intent: hits[0], orderId, confidence: hits.length === 1 ? 0.9 : 0.6, source: "heuristic" };
}

export const heuristicDeps: Deps = {
  classify: async (t) => heuristicClassify(t),
  draft: async (c) => ({ text: templateReply(c), source: "heuristic" }),
};

const firstName = (email: string) => {
  const n = (email.split("@")[0].split(/[._]/)[0].match(/^[A-Za-z]{1,20}/) ?? [""])[0];
  return n ? n[0].toUpperCase() + n.slice(1) : "there";
};

export async function runAgent(t: Ticket, deps: Deps, mode: "demo" | "live"): Promise<Run> {
  const steps: Step[] = [];
  const add = (tool: ToolName, title: string, input: string, output: string, source: Source, ok = true, rule?: string) => steps.push({ n: steps.length + 1, tool, title, input, output, source, ok, rule });
  const cls = await deps.classify(t);
  let { intent } = cls;
  add("classify_intent", "Read the ticket", `ticket ${t.id}: "${t.subject}"`, `${INTENT_LABEL[intent]} · ${Math.round(cls.confidence * 100)}% sure${cls.orderId ? ` · mentions ${cls.orderId}` : ""}`, cls.source);
  const lowConf = cls.confidence < 0.5;
  if (lowConf) { add("escalate", "Handed to a person", "confidence below 50%", "Less than 50% sure, so it did not guess", "rules"); intent = "escalate"; }

  let order: Order | null = null;
  if (intent !== "policy_question" && !(intent === "escalate" && !cls.orderId)) {
    const r = lookupOrder(cls.orderId, t.from);
    order = r.order;
    add("lookup_order", order ? `Found order ${order.id}` : "Could not find the order", cls.orderId ? `id=${cls.orderId}` : `email=${t.from}`, order ? `${order.item} · ${money(order.total)} · ${order.status} (${r.how})` : `Not found: ${r.how}`, "rules", !!order);
  }
  let faq = null;
  if (intent === "policy_question") {
    faq = searchFaq(`${t.subject} ${t.body}`);
    add("search_faq", faq ? "Found a help-centre answer" : "No help-centre answer", "ticket text", faq ? `“${faq.q}”` : "Nothing in the help centre matched", "rules", !!faq);
  }
  let policy: PolicyResult = checkPolicy(intent, order);
  if (intent === "policy_question" && !faq) policy = { kind: "escalate", rule: "FAQ", reason: "No FAQ answer found." };
  const verdict = { refund: "Refund allowed", cancel: "Cancellation allowed", reply: "Reply only", escalate: "Needs a person" }[policy.kind];
  add("check_policy", "Checked the policy", `${intent}${order ? ` · ${order.id}` : ""}`, `${verdict}${policy.amount !== undefined ? ` (${money(policy.amount)})` : ""}. ${policy.reason}`, "rules", true, policy.rule);
  if (policy.kind === "escalate") add("escalate", "Handed to a person", policy.rule, "Left a note for a senior agent", "rules");

  const ctx: DraftCtx = { intent, order, policy, faq, name: order ? order.customer.split(" ")[0] : firstName(t.from) };
  const d = await deps.draft(ctx, t);
  add("draft_reply", "Wrote a draft reply", `${policy.kind} · ${order?.id ?? "no order"}`, "Waiting for a person to approve it", d.source);
  return { ticketId: t.id, mode, intent, confidence: cls.confidence, orderId: order?.id ?? cls.orderId, steps, proposal: { kind: policy.kind, amount: policy.kind === "refund" || policy.kind === "cancel" ? policy.amount : undefined, reply: d.text, reason: policy.reason } };
}

export const isIntent = (v: unknown): v is Intent => typeof v === "string" && (INTENTS as string[]).includes(v);
