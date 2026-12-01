"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Mark } from "@/components/kit/icons";
import { Button } from "@/components/kit/ui";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { useDb } from "@/lib/use-db";
import { seedState, MEMBERS } from "@/lib/seed";
import { ROLE_LABEL } from "@/lib/db";

const ACCOUNTS = [
  { id: "m-priya", blurb: "Full access: team, billing, API keys, reset." },
  { id: "m-marcus", blurb: "Works tickets: approve, assign, edit knowledge." },
  { id: "m-jo", blurb: "Read-only: approving and editing are disabled." },
];
export function SignIn() {
  const [s, update] = useDb();
  const router = useRouter();
  const out = useSearchParams().get("out");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (out && s?.me) update((x) => ({ ...x, me: null })); }, [out, s?.me, update]);
  useEffect(() => { if (s?.me && !out) router.replace("/app/"); }, [s?.me, out, router]);
  const enter = async (id: string) => {
    setBusy(id); setErr(null);
    try {
      const base = s?.seeded ? s : await seedState();
      update(() => ({ ...base, me: id }));
      router.push("/app/");
    } catch { setErr("Could not start the demo workspace. Reload and try again."); setBusy(null); }
  };
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <main id="main" className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="mb-8 flex items-center gap-2.5"><Mark /><span className="font-display text-xl font-semibold">SupportPilot</span></Link>
          <h1 className="font-display text-3xl font-semibold">Open the demo workspace</h1>
          <p className="mt-2 text-sm text-muted-foreground">There are no real accounts or passwords here. Pick a sample teammate to see the product with that role. Everything stays in this browser.</p>
          <ul className="mt-6 space-y-3">
            {ACCOUNTS.map((a) => { const m = MEMBERS.find((x) => x.id === a.id)!; return (
              <li key={a.id}>
                <button onClick={() => enter(a.id)} disabled={!!busy} className="flex min-h-16 w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left hover:border-primary disabled:opacity-60">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{m.name.split(" ").map((w) => w[0]).join("")}</span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{busy === a.id ? "Preparing workspace…" : `Continue as ${m.name}`}</span><span className="block text-xs text-muted-foreground">{ROLE_LABEL[m.role]} · {a.blurb}</span></span>
                </button>
              </li>
            ); })}
          </ul>
          {err && <p role="alert" className="mt-3 text-sm text-bad">{err}</p>}
          {s?.seeded && <Button variant="ghost" size="sm" className="mt-4" onClick={() => { update(() => ({ ...s, me: null })); }}>Sign out of this browser</Button>}
          <p className="mt-6 text-xs text-muted-foreground">Fictional shop “Alder &amp; Finch”. All tickets, customers and numbers are sample data. <Link className="underline" href="/">Back to the product page</Link></p>
        </div>
        <div className="mx-auto mt-6 w-full max-w-md"><ThemeToggle /></div>
      </main>
      <aside className="paper hidden border-l border-border bg-sidebar p-12 lg:flex lg:flex-col lg:justify-center" aria-hidden>
        <p className="font-display text-3xl font-semibold leading-snug">“Every refund is code-checked, then a person approves it.”</p>
        <p className="mt-3 text-sm text-muted-foreground">How SupportPilot works: the agent proposes, policy code decides the amount, a human clicks approve, and the audit log keeps the evidence.</p>
      </aside>
    </div>
  );
}
