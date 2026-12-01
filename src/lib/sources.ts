import { POLICY } from "./data";
import type { Run } from "./agent";
import type { TicketRec } from "./db";

export type Source = { id: string; kind: "policy" | "faq" | "order"; title: string; excerpt: string };
const RULE_SECTION: Record<string, string> = { returns: "returns", damaged: "damaged", cancellations: "cancel", shipping: "shipping", "refund limit": "limit" };

/** The evidence behind a draft, derived from the agent's own tool calls (never invented). */
export function sourcesFor(t: TicketRec, run: Run): Source[] {
  const out: Source[] = [];
  const lookup = run.steps.find((s) => s.tool === "lookup_order" && s.ok);
  if (lookup) out.push({ id: "order", kind: "order", title: `Order ${run.orderId ?? ""}`, excerpt: lookup.output });
  const faq = run.steps.find((s) => s.tool === "search_faq" && s.ok);
  if (faq) out.push({ id: "faq", kind: "faq", title: "Help-centre FAQ", excerpt: faq.output });
  const pol = run.steps.find((s) => s.tool === "check_policy");
  const rule = pol?.output.match(/\[([^\]]+)\]\s*$/)?.[1] ?? "";
  const sec = POLICY.sections.find((x) => x.id === RULE_SECTION[rule]);
  if (sec) out.push({ id: `policy-${sec.id}`, kind: "policy", title: `Policy · ${sec.title}`, excerpt: sec.text });
  if (run.proposal.kind === "refund" && run.proposal.amount !== undefined && !out.some((o) => o.id === "policy-limit"))
    out.push({ id: "policy-limit", kind: "policy", title: "Policy · Refund approval limit", excerpt: POLICY.sections.find((x) => x.id === "limit")!.text });
  void t;
  return out;
}
export const confidenceBand = (c: number) => (c >= 0.8 ? "High" : c >= 0.5 ? "Medium" : "Low");
