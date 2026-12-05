"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/kit/icons";
import { useWorkspace } from "./workspace";

const STEPS: { id: string; title: string; href: string }[] = [
  { id: "run", title: "Re-run the agent on a ticket", href: "/app/inbox/?t=T-02" },
  { id: "approve", title: "Approve or reject a proposed action", href: "/app/inbox/?t=T-01" },
  { id: "assign", title: "Select tickets and assign them", href: "/app/inbox/" },
  { id: "kb", title: "Edit a help-centre answer", href: "/app/knowledge/" },
  { id: "export", title: "Export tickets as CSV", href: "/app/analytics/" },
];

/** Optional demo tour: a small pill that never blocks the work and can be dismissed. */
export function TourPill() {
  const { s, update } = useWorkspace();
  const [open, setOpen] = useState(false);
  if (s.onboarding.dismissed) return null;
  const done = STEPS.filter((x) => s.onboarding.steps[x.id]).length;
  return (
    <div className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="tnum min-h-9 rounded-full border border-border px-3 text-xs hover:bg-muted">Tour {done}/{STEPS.length}</button>
      {open && (
        <div className="rise absolute right-0 top-11 z-40 w-64 rounded-xl border border-border bg-card p-2 shadow-xl">
          <ol>{STEPS.map((x) => { const ok = !!s.onboarding.steps[x.id]; return (
            <li key={x.id}><Link href={x.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-[13px] hover:bg-muted">
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${ok ? "border-ok bg-ok-bg text-ok" : "border-border"}`} aria-hidden>{ok && <Icon name="check" size={12} />}</span>
              <span className={ok ? "text-muted-foreground line-through" : ""}>{x.title}</span>{ok && <span className="sr-only">(done)</span>}</Link></li>
          ); })}</ol>
          <button className="min-h-9 w-full rounded-lg text-xs text-muted-foreground underline" onClick={() => update((x) => ({ ...x, onboarding: { ...x.onboarding, dismissed: true } }))}>Hide tour</button>
        </div>
      )}
    </div>
  );
}
