import { FAQ, ORDERS, POLICY, TODAY, type ActionKind, type Intent, type Order } from "./data";

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
export const money = (n: number) => `$${n.toFixed(2)}`;
/** "Nov 20, 2026": the one date format a person reads. */
export const niceDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const ORDER_ID_RE = /\bAF-\d{5}\b/i;

/** Tool: look up an order by id, falling back to the sender's email (only if it matches exactly one order). */
export function lookupOrder(orderId: string | null, email: string): { order: Order | null; how: string } {
  if (orderId) {
    const o = ORDERS.find((x) => x.id === orderId.toUpperCase());
    return o ? { order: o, how: `matched id ${o.id}` } : { order: null, how: `no order with id ${orderId.toUpperCase()}` };
  }
  const byMail = ORDERS.filter((x) => x.email === email.trim().toLowerCase());
  if (byMail.length === 1) return { order: byMail[0], how: `no id in ticket; matched sender email to ${byMail[0].id}` };
  return { order: null, how: byMail.length ? "sender has several orders; need an order number" : "no order id and sender email not found" };
}

export type PolicyResult = { kind: ActionKind; rule: string; reason: string; amount?: number; /** Why we say no, worded for the customer. `reason` is internal. */ tell?: string };

/** Tool: apply the written policy. Deterministic; the LLM never decides money. */
export function checkPolicy(intent: Intent, order: Order | null): PolicyResult {
  if (intent === "escalate") return { kind: "escalate", rule: "human-only topics", reason: "Complaint, legal or personal request: a human must handle it." };
  if (intent === "policy_question") return { kind: "reply", rule: "FAQ", reason: "General question answered from the FAQ." };
  if (!order) return { kind: "reply", rule: "need order", reason: "No matching order; ask the customer for the order number." };
  const sinceDelivery = order.deliveredOn ? daysBetween(order.deliveredOn, TODAY) : null;
  if (intent === "order_status") {
    if (order.status === "shipped" && order.etaOn && daysBetween(order.etaOn, TODAY) > POLICY.lateEscalateDays)
      return { kind: "escalate", rule: "shipping", reason: `${daysBetween(order.etaOn, TODAY)} days past estimate (limit ${POLICY.lateEscalateDays}); a human arranges reship or refund.` };
    return { kind: "reply", rule: "shipping", reason: `Order is ${order.status}.` };
  }
  if (intent === "cancel_order") {
    return order.status === "processing"
      ? { kind: "cancel", rule: "cancellations", reason: "Not shipped yet, so it can be cancelled.", amount: order.total }
      : { kind: "reply", rule: "cancellations", reason: `Already ${order.status}; cancellation is no longer possible, offer returns.` };
  }
  if (order.status !== "delivered" || sinceDelivery === null)
    return { kind: "reply", rule: "returns", reason: `Order is ${order.status}, not delivered; nothing to return or refund yet.`, tell: "Your order hasn't been delivered yet, so there is nothing to return or refund at this stage." };
  if (intent === "damaged_item") {
    if (sinceDelivery > POLICY.damagedWindowDays) return { kind: "reply", rule: "damaged", reason: `Reported ${sinceDelivery} days after delivery (limit ${POLICY.damagedWindowDays}).`, tell: `We can refund damage reported within ${POLICY.damagedWindowDays} days of delivery, and this order arrived ${sinceDelivery} days ago, so I'm not able to refund it.` };
  } else {
    if (order.finalSale) return { kind: "reply", rule: "returns", reason: "Final-sale item; not returnable.", tell: "The item you ordered was sold as final sale, so I'm not able to take it back or refund it." };
    if (sinceDelivery > POLICY.returnWindowDays) return { kind: "reply", rule: "returns", reason: `${sinceDelivery} days since delivery (window ${POLICY.returnWindowDays}).`, tell: `Returns are open for ${POLICY.returnWindowDays} days after delivery, and this order arrived ${sinceDelivery} days ago, so I'm not able to refund it.` };
  }
  if (order.total > POLICY.refundApprovalLimit)
    return { kind: "escalate", rule: "refund limit", reason: `${money(order.total)} is over the ${money(POLICY.refundApprovalLimit)} limit; a senior rep must approve.`, amount: order.total };
  return { kind: "refund", rule: intent === "damaged_item" ? "damaged" : "returns", reason: `Eligible: ${sinceDelivery} days since delivery.`, amount: order.total };
}

/** Tool: search the FAQ by word overlap. */
let faqList = FAQ;
/** The knowledge base page edits this list; the agent searches the live copy. */
export const setFaq = (l: { q: string; a: string }[]) => { faqList = l; };
export function searchFaq(text: string): { q: string; a: string } | null {
  const words = new Set(text.toLowerCase().match(/[a-z]{4,}/g) ?? []);
  let best: { q: string; a: string } | null = null, bestScore = 0;
  for (const f of faqList) {
    const score = (f.q.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => words.has(w)).length;
    if (score > bestScore) { best = f; bestScore = score; }
  }
  return best;
}

export type DraftCtx = { intent: Intent; order: Order | null; policy: PolicyResult; faq: { q: string; a: string } | null; name: string };

/** Template reply (heuristic mode). Facts come from tools only. */
export function templateReply(c: DraftCtx): string {
  const hi = `Hi ${c.name},\n\n`;
  const bye = "\n\nBest,\nAlder & Finch Support";
  const o = c.order;
  if (c.policy.kind === "escalate") return `${hi}Thanks for getting in touch. I've passed your message to a senior team member who will follow up personally within one business day.${bye}`;
  if (!o) {
    if (c.intent === "policy_question" && c.faq) return `${hi}${c.faq.a}${bye}`;
    return `${hi}Thanks for reaching out. Could you share your order number (it looks like AF-48210) so I can look into this?${bye}`;
  }
  switch (c.intent) {
    case "order_status":
      return o.status === "processing" ? `${hi}Order ${o.id} (${o.item}) is being prepared and has not shipped yet.${bye}`
        : o.status === "shipped" ? `${hi}Order ${o.id} (${o.item}) shipped on ${niceDay(o.shippedOn!)} with ${o.carrier} (tracking ${o.tracking}). Estimated delivery: ${niceDay(o.etaOn!)}.${bye}`
        : `${hi}Order ${o.id} (${o.item}) was delivered on ${niceDay(o.deliveredOn!)} by ${o.carrier} (tracking ${o.tracking}).${bye}`;
    case "cancel_order":
      return c.policy.kind === "cancel" ? `${hi}Order ${o.id} hasn't shipped, so I've cancelled it and refunded ${money(o.total)} to your original payment method.${bye}`
        : `${hi}Order ${o.id} has already ${o.status === "shipped" ? "shipped" : "been delivered"}, so I can't cancel it. You can return it within ${POLICY.returnWindowDays} days of delivery for a refund.${bye}`;
    case "damaged_item":
    case "return_refund":
      return c.policy.kind === "refund" ? `${hi}I'm sorry about that. ${c.intent === "damaged_item" ? "No return is needed. " : ""}I've issued a full refund of ${money(o.total)} for order ${o.id}. It should reach your original payment method in 3–5 business days.${bye}`
        : `${hi}Thanks for your message about order ${o.id}. ${c.policy.tell ?? "I'm not able to refund this order."}${o.finalSale ? "" : " If you think this is a mistake, reply and a teammate will review it."}${bye}`;
    default:
      return c.faq ? `${hi}${c.faq.a}${bye}` : `${hi}Thanks for your message. A teammate will get back to you shortly.${bye}`;
  }
}
