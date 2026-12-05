import Link from "next/link";
import { Icon, Mark, GitHubIcon } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { PLANS } from "@/lib/plans";

const STEPS = [
  ["Reads the ticket", "Classifies intent and finds the order number, with a confidence score you can see."],
  ["Checks the facts", "Looks up the order, searches your help centre and applies your written policy in code."],
  ["Drafts with sources", "Writes a reply that cites the policy and order lines it used. Edit it or ask for another take."],
  ["A person approves", "Refunds and cancellations wait for a click. Everything lands in the audit log."],
];
const FEATURES = [
  ["inbox", "A real shared inbox", "Saved views, filters, search, bulk assign and resolve, SLA timers and keyboard shortcuts."],
  ["shield", "Policy as code", "Return windows, final-sale and refund limits are deterministic rules. The model never decides money."],
  ["flask", "Evals before you ship", "Run the agent over hand-labelled tickets and see intent, order and action accuracy, plus unsafe-refund count."],
  ["chart", "Analytics from your own tickets", "Approval rate, edit rate, CSAT, escalation reasons and cost per ticket, with the definitions shown."],
  ["users", "Roles and audit trail", "Admin, agent, QA reviewer and viewer. Every approval, edit and assignment is recorded with who and when."],
  ["key", "Bring your own model key", "Runs offline in a labelled rule-based demo mode, or streams from OpenAI, Anthropic or Gemini with your key."],
] as const;
const ROWS = [
  ["See why the agent decided", "Every step, source and confidence on screen", "Often a summary or a score"],
  ["Who decides a refund", "Policy code + a human approval", "The model, within a prompt"],
  ["How you pay", "Flat plan, no per-resolution fee", "Seats + add-ons + per-outcome fees"],
  ["Try it first", "Free demo, no key, no sign-up", "Sales call or trial setup"],
];
const FAQS = [
  ["Is this a real product?", "It is a portfolio demo built by Akshay Kumar to show how a support agent with human approval can work. The shop, customers and numbers are made up. No emails are sent and no money moves."],
  ["Does it call an AI model?", "By default no: demo mode uses a keyword-based classifier and templates, and says so on screen. Add your own OpenAI, Anthropic or Gemini key in Settings to stream real model drafts. The key stays in memory only."],
  ["Where is my data?", "In your browser's local storage. Nothing is uploaded. Use “Reset demo data” in Settings to start over."],
];

export function Landing() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
          <Link href="/" className="flex items-center gap-2.5"><Mark /><span className="font-display text-base font-semibold sm:text-lg">SupportPilot</span></Link>
          <nav aria-label="Site" className="flex items-center text-sm sm:gap-1">
            <a href="#how" className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-muted sm:inline-flex">How it works</a>
            <a href="#pricing" className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-muted sm:inline-flex">Pricing</a>
            <a href="https://github.com/akshay-official-me/supportpilot-ai" target="_blank" rel="noopener noreferrer" aria-label="GitHub repository" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-muted sm:px-3"><GitHubIcon /><span className="hidden sm:inline">GitHub</span></a>
            <ThemeToggle />
            <Link href="/signin/" className="ml-1 inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-primary px-3 sm:px-4 font-medium text-primary-foreground hover:opacity-90">Open demo</Link>
          </nav>
        </div>
      </header>
      <main id="main">
        <section className="border-b border-border bg-rail text-rail-fg">
          <div className="mx-auto max-w-6xl px-4 pt-14 lg:pt-20">
            <h1 className="max-w-3xl font-display text-4xl font-semibold leading-[1.05] text-white sm:text-6xl">Answer routine tickets in seconds. A person approves every refund.</h1>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
              <p className="max-w-xl text-lg">SupportPilot reads the ticket, checks the order and your policy, drafts a reply with its sources, and waits for a human click before any money moves.</p>
              <div className="rail">
                <div className="flex flex-wrap gap-3">
                  <Link href="/signin/" className="inline-flex min-h-12 items-center rounded-lg bg-[#fffcf6] px-6 font-semibold text-[#17362a] hover:opacity-90">Open the live demo</Link>
                  <a href="#how" className="inline-flex min-h-12 items-center rounded-lg border border-white/30 px-6 font-medium text-white hover:bg-white/10">See how it works</a>
                </div>
                <p className="mt-2 text-xs">No sign-up or key. Sample workspace for a made-up shop, Alder &amp; Finch.</p>
              </div>
            </div>
            <Preview />
          </div>
        </section>

        <section id="how" className="mx-auto max-w-3xl px-4 py-16" aria-labelledby="how-h">
          <h2 id="how-h" className="font-display text-3xl font-semibold">One ticket, start to finish</h2>
          <ol className="mt-8">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="relative flex gap-4 pb-8 last:pb-0">
                {i < STEPS.length - 1 && <span aria-hidden className="absolute bottom-0 left-[17px] top-9 w-px bg-border" />}
                <span className="tnum flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-card text-sm font-semibold text-primary" aria-hidden>{i + 1}</span>
                <div><h3 className="pt-1 font-display text-xl font-semibold">{t}</h3><p className="mt-1 text-muted-foreground">{d}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y border-border bg-sidebar" aria-labelledby="feat-h">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 id="feat-h" className="font-display text-3xl font-semibold">What is inside</h2>
            <ul className="mt-8 grid gap-x-10 sm:grid-cols-2">
              {FEATURES.map(([i, t, d]) => (
                <li key={t} className="flex gap-3 border-t border-border py-5"><Icon name={i} className="mt-1 shrink-0 text-primary" /><div><h3 className="font-display text-lg font-semibold">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></div></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="cmp-h">
          <h2 id="cmp-h" className="font-display text-3xl font-semibold">Where it differs from typical AI helpdesks</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Based on what Intercom, Zendesk, Decagon, Gorgias and Front show on their public pages (see research/COMPETITORS.md in the repo). “Typical” means common, not universal.</p>
          <div className="mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison table, scrollable">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <thead><tr className="border-b border-border text-muted-foreground"><th scope="col" className="py-3 pr-4 font-medium">Question</th><th scope="col" className="py-3 pr-4 font-medium text-primary">SupportPilot</th><th scope="col" className="py-3 font-medium">Typical AI helpdesk</th></tr></thead>
              <tbody>{ROWS.map((r) => <tr key={r[0]} className="border-b border-border/70"><th scope="row" className="py-3 pr-4 font-medium">{r[0]}</th><td className="py-3 pr-4">{r[1]}</td><td className="py-3 text-muted-foreground">{r[2]}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section id="pricing" className="border-y border-border bg-sidebar" aria-labelledby="price-h">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 id="price-h" className="font-display text-3xl font-semibold">Flat plans, no per-resolution fees</h2>
            <p className="mt-2 text-sm text-muted-foreground">Sample pricing for the demo. Nothing can be bought here.</p>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {PLANS.map((p) => (
                <li key={p.id} className={`rounded-xl border bg-card p-6 ${p.id === "growth" ? "border-primary" : "border-border"}`}>
                  <h3 className="font-display text-xl font-semibold">{p.name}</h3><p className="mt-1 text-sm text-muted-foreground">{p.blurb}</p>
                  <p className="tnum mt-4 font-display text-4xl font-semibold">${p.price}<span className="text-base font-normal text-muted-foreground"> / month</span></p>
                  <ul className="mt-4 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-ok" />{f}</li>)}</ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16" aria-labelledby="faq-h">
          <h2 id="faq-h" className="font-display text-3xl font-semibold">Questions</h2>
          <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
            {FAQS.map(([q, a]) => <details key={q} className="group p-4"><summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-medium">{q}<Icon name="chevron" size={16} className="shrink-0 transition-transform group-open:rotate-90" /></summary><p className="pb-2 text-sm text-muted-foreground">{a}</p></details>)}
          </div>
          <div className="mt-10 text-center"><Link href="/signin/" className="inline-flex min-h-12 items-center rounded-lg bg-primary px-6 font-medium text-primary-foreground hover:opacity-90">Open the live demo</Link></div>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        Portfolio demo built by Akshay Kumar, available for freelance AI and full-stack projects. MIT licence. Sample data only; not a real service.
      </footer>
    </>
  );
}

/** A real fragment of the product (list, conversation, agent trail), drawn in HTML so it follows the theme. Decorative. */
function Preview() {
  const queue = [["Maya Chen", "Return my blanket", "Refund $89.00"], ["Liam Ortiz", "Where is my bottle?", "Reply ready"], ["Aisha Khan", "Refund for mugs", "Reply ready"], ["Noah Brooks", "Cancel please", "Cancellation"]];
  const trail = [["Read the ticket", "Return / refund · 90% sure"], ["Found order AF-48201", "Delivered 11 days ago"], ["Checked the policy", "Refund allowed ($89.00)"], ["Wrote a draft reply", "Waiting for a person"]];
  return (
    <div aria-hidden className="mt-12 grid grid-cols-1 overflow-hidden rounded-t-2xl border border-b-0 border-white/20 bg-card text-left text-[13px] text-foreground sm:grid-cols-[1fr_1.4fr] lg:grid-cols-[1fr_1.6fr_1.1fr]">
      <ul className="hidden border-r border-border sm:block">
        {queue.map(([n, s, chip], i) => (
          <li key={s} className={`border-b border-l-[3px] border-b-border px-3 py-3 ${i === 0 ? "border-l-primary bg-primary/10" : "border-l-transparent"}`}><p className="text-xs text-muted-foreground">{n}</p><p className="truncate font-semibold">{s}</p><p className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5 text-xs">{chip}</p></li>
        ))}
      </ul>
      <div className="min-w-0 space-y-3 bg-background p-4">
        <p className="rounded-2xl rounded-tl-sm border border-border bg-card p-3">Hi, I&apos;d like to return the wool blanket from order AF-48201. Can I get a refund?</p>
        <div className="ml-4 rounded-2xl rounded-tr-sm border-2 border-primary/40 bg-card p-3"><p className="font-semibold">Proposed: refund $89.00</p><p className="mt-1 text-muted-foreground">Hi Maya, I&apos;m sorry about that. I&apos;ve issued a full refund of $89.00 for order AF-48201…</p><div className="mt-2 flex flex-wrap gap-2"><span className="rounded-lg bg-primary px-3 py-1.5 font-medium text-primary-foreground">Approve refund &amp; send</span><span className="rounded-lg border border-border px-3 py-1.5">Reject</span></div></div>
      </div>
      <ol className="col-span-full border-t border-border bg-sidebar p-4 lg:col-span-1 lg:border-l lg:border-t-0">
        {trail.map(([h, d]) => <li key={h} className="flex gap-2.5 pb-3 last:pb-0"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" /><span><span className="block font-semibold">{h}</span><span className="text-muted-foreground">{d}</span></span></li>)}
      </ol>
    </div>
  );
}
