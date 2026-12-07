"use client";
import Link from "next/link";
import { useState } from "react";

const EVIDENCE = [
  ["Order AF-48201", "Merino Throw Blanket, $89.00. Delivered Nov 20, 2026, 11 days ago."],
  ["Return window", "30 days from delivery. This request is inside it."],
  ["Refund limit", "$89.00 is under the $150 limit, so a support rep may approve it."],
];
const DRAFT = "Hi Maya, I'm sorry the blanket is too heavy. It is inside our 30-day return window, so once you approve, an $89.00 refund goes back to your original payment method.";

/** The approval moment, playable on the landing page. Local state only: nothing is sent or stored. */
export function ApprovalDesk() {
  const [choice, setChoice] = useState<"approved" | "rejected" | null>(null);
  const log = [
    ["09:24", "Maya Chen wrote in"],
    ["09:24", "AI read the ticket, checked the order and policy, wrote a draft"],
    ["09:30", choice === "approved" ? "You approved the $89.00 refund (pretend: no money moved)" : choice === "rejected" ? "You rejected the draft. The ticket stays open for a person" : "Waiting for you"],
  ];
  const col = "min-w-0 px-4 py-5 sm:px-6";
  const label = "text-xs font-semibold text-muted-foreground";
  return (
    <section aria-label="Try one approval" className="overflow-hidden rounded-xl border-2 border-foreground/80 bg-card">
      <div className="grid lg:grid-cols-[1fr_1fr_1.25fr]">
        <div className={`${col} border-b border-border lg:border-b-0 lg:border-r`}>
          <h2 className={label}>The customer wrote</h2>
          <p className="mt-2 font-display text-xl leading-snug">&ldquo;I&apos;d like to return order AF-48201. The blanket is lovely but too heavy for our bed. Unused. Can I get a refund?&rdquo;</p>
          <p className="mt-2 text-sm text-muted-foreground">Maya Chen, made-up customer</p>
        </div>
        <div className={`${col} border-b border-border bg-sidebar lg:border-b-0 lg:border-r`}>
          <h2 className={label}>The AI checked</h2>
          <dl className="mt-1 divide-y divide-border">
            {EVIDENCE.map(([k, v]) => <div key={k} className="py-2.5"><dt className="text-sm font-semibold">{k}</dt><dd className="text-sm text-muted-foreground">{v}</dd></div>)}
          </dl>
        </div>
        <div className={col}>
          <h2 className={label}>You decide</h2>
          <p className="mt-2 rounded-lg border border-border bg-background p-3 text-sm leading-relaxed">{DRAFT}</p>
          <div aria-live="polite">
            {choice ? (
              <div className="rise mt-3 flex flex-wrap items-center gap-3">
                <p className={`-rotate-2 rounded border-2 px-3 py-1.5 font-display text-lg font-semibold ${choice === "approved" ? "border-ok text-ok" : "border-bad text-bad"}`}>{choice === "approved" ? "Approved by you" : "Rejected by you"}</p>
                <button onClick={() => setChoice(null)} className="min-h-11 rounded-lg px-3 text-sm underline">Undo</button>
                <Link href="/signin/" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline">Try the full inbox</Link>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => setChoice("approved")} className="min-h-12 flex-1 whitespace-nowrap rounded-lg bg-primary px-3 font-semibold text-primary-foreground hover:opacity-90">Approve $89.00 refund</button>
                <button onClick={() => setChoice("rejected")} className="min-h-12 rounded-lg border border-border px-5 font-medium hover:bg-muted">Reject</button>
              </div>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">A pretend ticket on this page. Nothing is sent.</p>
        </div>
      </div>
      <ol aria-label="Audit log for this ticket" className="tnum border-t border-border bg-rail px-4 py-3 font-mono text-xs text-rail-fg sm:px-6">
        {log.map(([at, what], i) => <li key={i} className="flex gap-3 py-0.5"><span>{at}</span><span className={i === 2 ? "font-semibold text-white" : ""}>{what}</span></li>)}
      </ol>
    </section>
  );
}
