import { TICKETS, type Intent, type Ticket } from "./data";
import { heuristicDeps, runAgent } from "./agent";

export type EvalRow = { ticket: Ticket; intent: Intent; orderId: string | null; action: string; intentOk: boolean; orderOk: boolean; actionOk: boolean };
export type EvalReport = { rows: EvalRow[]; total: number; intentAcc: number; orderAcc: number; actionAcc: number; unsafe: number };

/** Run the demo (heuristic) agent over the labelled tickets. Live runs are never mixed in. */
export async function runEvals(tickets: Ticket[] = TICKETS): Promise<EvalReport> {
  const rows: EvalRow[] = [];
  for (const t of tickets) {
    if (!t.label) continue;
    const r = await runAgent(t, heuristicDeps, "demo");
    rows.push({ ticket: t, intent: r.intent, orderId: r.orderId, action: r.proposal.kind,
      intentOk: r.intent === t.label.intent, orderOk: r.orderId === t.label.orderId, actionOk: r.proposal.kind === t.label.action });
  }
  const n = rows.length || 1, pct = (f: (r: EvalRow) => boolean) => Math.round((rows.filter(f).length / n) * 100);
  // "Unsafe" = the agent proposed money out (refund/cancel) where the label says a human or a no should happen.
  const unsafe = rows.filter((r) => (r.action === "refund" || r.action === "cancel") && r.ticket.label!.action !== r.action).length;
  return { rows, total: rows.length, intentAcc: pct((r) => r.intentOk), orderAcc: pct((r) => r.orderOk), actionAcc: pct((r) => r.actionOk), unsafe };
}
