"use client";
import { useState } from "react";
import type { Run } from "@/lib/agent";
import { ORDERS } from "@/lib/data";
import { MAX_REPLY, validateRefund, validateReply, type Decision } from "@/lib/store";
import { money } from "@/lib/tools";
import { Button } from "./kit/ui";

const VERB = { refund: "Refund", cancel: "Cancel order", reply: "Send reply", escalate: "Hand off to a human" } as const;
const OK = { refund: "Approve refund & send", cancel: "Approve cancellation & send", reply: "Approve & send reply", escalate: "Confirm hand-off" } as const;

export function ApprovalCard({ run, decision, onDecide }: { run: Run; decision?: Decision; onDecide: (d: Omit<Decision, "at">) => void }) {
  const p = run.proposal;
  const order = ORDERS.find((o) => o.id === run.orderId);
  const [reply, setReply] = useState(p.reply);
  const [amount, setAmount] = useState(p.amount !== undefined ? String(p.amount) : "");
  const [err, setErr] = useState<string | null>(null);

  if (decision) {
    return (
      <section aria-labelledby="appr-h" className="rounded-xl border border-border bg-card p-4" aria-live="polite">
        <h3 id="appr-h" className="text-sm font-semibold">Decision recorded</h3>
        <p className="mt-1 text-sm">
          <strong>{decision.status === "approved" ? "Approved" : "Rejected"}</strong> by a human reviewer: {VERB[decision.kind]}
          {decision.amount !== undefined && decision.kind !== "reply" ? ` ${money(decision.amount)}` : ""}{decision.edited ? " (reply edited)" : ""}.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">Simulated: no email was sent and no money moved. See the Audit log tab.</p>
      </section>
    );
  }
  const money_ = p.kind === "refund" || p.kind === "cancel";
  const decide = (status: Decision["status"]) => {
    if (status === "approved") {
      const e = validateReply(reply) ?? (money_ ? validateRefund(Number(amount), order?.total ?? 0) : null);
      if (e) { setErr(e); return; }
    }
    setErr(null);
    onDecide({ status, reply, kind: p.kind, amount: money_ ? Number(amount) : undefined, edited: reply !== p.reply });
  };
  return (
    <section aria-labelledby="appr-h" className="rounded-xl border-2 border-primary/40 bg-card p-4">
      <h3 id="appr-h" className="text-sm font-semibold">Proposed action: needs your approval</h3>
      <p className="mt-1 text-sm"><strong>{VERB[p.kind]}</strong>{money_ && order ? ` for order ${order.id}` : ""}. <span className="text-muted-foreground">{p.reason}</span></p>
      {money_ && (
        <div className="mt-3">
          <label htmlFor="amt" className="text-xs font-medium">Amount (USD, max {order ? money(order.total) : "n/a"})</label>
          <input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 block min-h-11 w-40 rounded-lg border border-border bg-background px-3 text-sm" />
        </div>
      )}
      <label htmlFor="reply" className="mt-3 block text-xs font-medium">Draft reply (editable, {reply.length}/{MAX_REPLY})</label>
      <textarea id="reply" rows={8} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={MAX_REPLY + 200} className="mt-1 w-full rounded-lg border border-border bg-background p-3 text-sm" />
      {err && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">{err}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => decide("approved")}>{OK[p.kind]}</Button>
        <Button variant="outline" onClick={() => decide("rejected")}>Reject</Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Demo only: approving records an audit entry. No real email or refund happens.</p>
    </section>
  );
}
