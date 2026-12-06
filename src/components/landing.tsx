import Link from "next/link";
import { Mark, GitHubIcon } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { PLANS } from "@/lib/plans";
import { ApprovalDesk } from "./landing-desk";

const AGENT = ["Reads the ticket and says how sure it is", "Finds the order", "Applies your written return and refund rules in code", "Drafts a reply that cites what it used"];
const PERSON = ["Approves or rejects every refund and cancellation", "Edits the reply before it goes", "Takes over complaints, legal threats and personal requests", "Can reopen a ticket; every step is recorded with who and when"];
const INSIDE = [
  ["Shared inbox", "Sorted by what is due first, with saved views, search, bulk actions and keyboard shortcuts."],
  ["Evals", "Run the agent over hand-labelled tickets and see intent, order and action accuracy, plus unsafe refunds."],
  ["Analytics", "Approval and edit rates, escalation reasons, CSAT and cost per ticket for the range you pick."],
  ["Roles and audit", "Admin, agent, QA reviewer and viewer. Approvals, edits and assignments are logged."],
  ["Your own model", "A labelled rule-based demo mode offline, or OpenAI, Anthropic or Gemini with your key."],
];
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
            <a href="#how" className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-muted sm:inline-flex">Who approves</a>
            <a href="#pricing" className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-muted sm:inline-flex">Pricing</a>
            <a href="https://github.com/akshay-official-me/supportpilot-ai" target="_blank" rel="noopener noreferrer" aria-label="GitHub repository" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-muted sm:px-3"><GitHubIcon /><span className="hidden sm:inline">GitHub</span></a>
            <ThemeToggle />
            <Link href="/signin/" className="ml-1 inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-primary px-3 sm:px-4 font-medium text-primary-foreground hover:opacity-90">Open demo</Link>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4">
        <section className="pb-14 pt-6 sm:pt-10">
          <div className="grid items-end gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
            <h1 className="font-display text-3xl font-semibold leading-[1.08] sm:text-5xl">The agent does the legwork. You approve the refund.</h1>
            <p className="text-muted-foreground">SupportPilot is a support desk where no money moves without a person. Try the decision below, then open the full workspace: no sign-up or key.</p>
          </div>
          <div className="mt-6"><ApprovalDesk /></div>
        </section>

        <Band id="how" title="Who may do what">
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
            {([["The agent, on its own", AGENT], ["Only a person", PERSON]] as const).map(([h, list]) => (
              <div key={h}><h3 className="border-b-2 border-foreground/80 pb-2 font-display text-xl font-semibold">{h}</h3>
                <ul>{list.map((x) => <li key={x} className="border-b border-border py-3">{x}</li>)}</ul></div>
            ))}
          </div>
        </Band>

        <Band id="inside" title="In the workspace">
          <dl className="border-t border-border">
            {INSIDE.map(([t, d]) => <div key={t} className="grid gap-1 border-b border-border py-3 sm:grid-cols-[180px_1fr] sm:gap-6"><dt className="font-semibold">{t}</dt><dd className="text-muted-foreground">{d}</dd></div>)}
          </dl>
        </Band>

        <Band id="compare" title="Next to a typical AI helpdesk" note="Based on public pages of Intercom, Zendesk, Decagon, Gorgias and Front (research/COMPETITORS.md in the repo). Typical means common, not universal.">
          <div aria-hidden className="hidden grid-cols-[1fr_1.1fr_1.1fr] gap-6 border-b-2 border-foreground/80 pb-2 text-sm font-semibold sm:grid"><span>Question</span><span className="text-primary">SupportPilot</span><span>Typical AI helpdesk</span></div>
          <ul className="border-t border-border sm:border-t-0">
            {ROWS.map(([q, us, them]) => (
              <li key={q} className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-border py-3 text-sm sm:grid-cols-[1fr_1.1fr_1.1fr] sm:gap-6">
                <h3 className="col-span-2 font-semibold sm:col-span-1">{q}</h3>
                <p><span className="block text-xs font-semibold text-primary sm:sr-only">SupportPilot</span>{us}</p>
                <p className="text-muted-foreground"><span className="block text-xs font-semibold sm:sr-only">Typical AI helpdesk</span>{them}</p>
              </li>
            ))}
          </ul>
        </Band>

        <Band id="pricing" title="Flat plans" note="Sample pricing for the demo. Nothing can be bought here. No per-resolution fee.">
          <ul className="border-t-2 border-foreground/80">
            {PLANS.map((p) => (
              <li key={p.id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 border-b border-border py-4 sm:grid-cols-[180px_1fr_auto]">
                <h3 className="font-display text-xl font-semibold">{p.name}</h3>
                <p className="tnum text-right font-display text-2xl font-semibold sm:order-3">${p.price}<span className="text-sm font-normal text-muted-foreground"> / month</span></p>
                <div className="col-span-2 text-sm sm:col-span-1"><p>{p.blurb}</p><p className="mt-1 text-muted-foreground">{p.features.join(" · ")}</p></div>
              </li>
            ))}
          </ul>
        </Band>

        <Band id="faq" title="Straight answers">
          <dl className="border-t border-border">
            {FAQS.map(([q, a]) => <div key={q} className="border-b border-border py-4"><dt className="font-semibold">{q}</dt><dd className="mt-1 max-w-2xl text-muted-foreground">{a}</dd></div>)}
          </dl>
          <Link href="/signin/" className="mt-8 inline-flex min-h-12 items-center rounded-lg bg-primary px-6 font-semibold text-primary-foreground hover:opacity-90">Open the live demo</Link>
        </Band>
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        Portfolio demo built by Akshay Kumar, available for freelance AI and full-stack projects. MIT licence. Sample data only; not a real service.
      </footer>
    </>
  );
}

/** One grid for every section: the question on the left, the answer on the right. */
function Band({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="grid scroll-mt-16 gap-4 border-t border-border py-12 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
      <div><h2 id={`${id}-h`} className="font-display text-2xl font-semibold">{title}</h2>{note && <p className="mt-2 text-sm text-muted-foreground">{note}</p>}</div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
