import { SiteShell } from "@/components/kit/site-shell";
import { HeroArt } from "@/components/kit/icons";
import { SupportPilot } from "@/components/supportpilot";

export default function Home() {
  return (
    <SiteShell name="SupportPilot AI" tagline="AI support agent with human approval · portfolio demo" repo="https://github.com/akshay-official-me/supportpilot-ai">
      <section className="paper mb-8 grid items-center gap-8 rounded-2xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-accent">Demo · sample data for “Alder &amp; Finch”, a made-up home-goods brand</p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl">Answer routine tickets in seconds. A person approves every refund.</h1>
          <p className="mt-3 text-muted-foreground">
            The agent finds the order, checks the returns policy, drafts the reply or hands off to a human, and shows every tool call it made. Try it on the sample inbox with no key, or add your own OpenAI, Anthropic or Gemini key to run the same flow on a live model.
          </p>
        </div>
        <HeroArt className="w-full" />
      </section>
      <SupportPilot />
    </SiteShell>
  );
}
