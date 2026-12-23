import Link from "next/link";
import { Mark, GitHubIcon } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { ORDERS } from "@/lib/data";
import { checkPolicy, money } from "@/lib/tools";
import { ApprovalDesk } from "./landing-desk";

const AGENT = ["Reads the ticket and says how sure it is", "Finds the order", "Applies your written return and refund rules in code", "Drafts a reply that cites what it used"];
const PERSON = ["Approves or rejects every refund and cancellation", "Edits the reply before it goes", "Takes over complaints, legal threats and personal requests", "Can reopen a ticket; every step is recorded with who and when"];
const INSIDE = [
  ["Shared inbox", "Sorted by what is due first, with saved views, search, bulk actions and keyboard shortcuts."],
  ["Evals", "Run the AI over hand-labeled tickets and see intent, order and action accuracy, plus unsafe refunds."],
  ["Analytics", "Approval and edit rates, escalation reasons, CSAT and cost per ticket for the range you pick."],
  ["Roles and audit", "Admin, support rep, QA reviewer and viewer. Approvals, edits and assignments are logged."],
  ["Your own model", "A labeled rule-based demo mode offline, or OpenAI, Anthropic or Gemini with your key."],
];
// Run through the same policy code the app uses, so the page cannot promise a different outcome.
const CASES = ([
  ["AF-48201", "return_refund", "wants to return a throw blanket"],
  ["AF-48207", "return_refund", "wants to return a weekender bag"],
  ["AF-48206", "return_refund", "wants to return a candle"],
  ["AF-48203", "return_refund", "wants to return a mug set"],
  ["AF-48204", "cancel_order", "wants to cancel a tote"],
] as const).map(([id, intent, asks]) => {
  const order = ORDERS.find((o) => o.id === id)!;
  return { order, asks, p: checkPolicy(intent, order) };
});
const WHO_DECIDES = { refund: "A support rep approves the refund", cancel: "A support rep approves the cancellation", reply: "No money moves; a rep checks the reply", escalate: "Held for a senior rep" } as const;

export function Landing() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
          <Link href="/" className="flex items-center gap-2.5"><Mark /><span className="font-display text-base font-semibold sm:text-lg">SupportPilot</span></Link>
          <nav aria-label="Site" className="flex items-center text-sm sm:gap-1">
            <a href="#how" className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-muted sm:inline-flex">Who approves</a>
            <a href="#rules" className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-muted sm:inline-flex">The rules</a>
            <a href="https://github.com/akshay-official-me/supportpilot-ai" target="_blank" rel="noopener noreferrer" aria-label="GitHub repository" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-muted sm:px-3"><GitHubIcon /><span className="hidden sm:inline">GitHub</span></a>
            <ThemeToggle />
            <Link href="/signin/" className="ml-1 inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-primary px-3 sm:px-4 font-medium text-primary-foreground hover:opacity-90">Open demo</Link>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4">
        <section className="pb-14 pt-6 sm:pt-10">
          <div className="grid items-end gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
            <h1 className="text-balance font-display text-3xl font-semibold leading-[1.08] sm:text-5xl">AI does the legwork. <span className="inline-block">You approve the refund.</span></h1>
            <p className="text-muted-foreground">SupportPilot is a support desk where no money moves without a person. Try the decision below, then open the full workspace: no sign-up or key.</p>
          </div>
          <div className="mt-6"><ApprovalDesk /></div>
        </section>

        <Band id="how" title="Who may do what">
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
            {([["The AI, on its own", AGENT], ["Only a person", PERSON]] as const).map(([h, list]) => (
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

        <Band id="rules" title="Five requests, five checks" note="Made-up orders, run through the same rules the app applies. Dates are counted from the sample day.">
          <ul className="border-t-2 border-foreground/80">
            {CASES.map(({ order, asks, p }) => (
              <li key={order.id} className="grid gap-x-6 gap-y-1 border-b border-border py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                <div><h3 className="font-semibold">{order.customer} {asks}</h3><p className="tnum text-sm text-muted-foreground">{order.id} · {money(order.total)}</p></div>
                <div className="text-sm"><p className="font-semibold text-primary">{p.rule === "returns" && p.kind === "reply" ? "Refused: no refund, a rep checks the reply" : WHO_DECIDES[p.kind]}</p><p className="text-muted-foreground">{p.reason}</p></div>
              </li>
            ))}
          </ul>
        </Band>

        <section aria-labelledby="try-h" className="mb-12 rounded-2xl bg-primary px-5 py-8 text-primary-foreground sm:px-10">
          <h2 id="try-h" className="text-balance font-display text-2xl font-semibold">Decide the next one yourself</h2>
          <p className="mt-2 max-w-2xl text-sm">A portfolio demo by Akshay Kumar. The shop, customers and numbers are made up; no emails are sent and no money moves. By default no AI model is called: keyword rules and templates draft the replies, and the screen says so. Add your own OpenAI, Anthropic or Gemini key in Settings for model drafts. Your data stays in this browser.</p>
          <Link href="/signin/" className="mt-5 inline-flex min-h-12 items-center rounded-lg bg-card px-6 font-semibold text-foreground hover:opacity-90">Open the live demo</Link>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        Portfolio demo built by <a className="inline-flex min-h-11 items-center underline" href="https://akshay.ceo/" target="_blank" rel="noopener">Akshay Kumar</a>, available for freelance AI and full-stack projects. MIT license. Sample data only; not a real service.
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
