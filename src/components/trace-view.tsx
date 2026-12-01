import type { Run } from "@/lib/agent";
import { Badge } from "./kit/ui";
import { ToolIcon } from "./kit/icons";

const SRC = { heuristic: "Heuristic (no LLM)", rules: "Rules", llm: "Live LLM" } as const;

export function TraceView({ run }: { run: Run }) {
  return (
    <section aria-labelledby="trace-h">
      <h3 id="trace-h" className="text-sm font-semibold">Agent steps <span className="font-normal text-muted-foreground">({run.mode === "live" ? "live run with your key" : "demo run: rules computed locally, not an LLM"})</span></h3>
      <ol className="mt-2 space-y-2">
        {run.steps.map((s) => (
          <li key={s.n} className="rise flex gap-3 rounded-lg border border-border bg-card p-3 text-sm">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><ToolIcon tool={s.tool} /></span>
            <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-muted-foreground">{String(s.n).padStart(2, "0")}</span>
              <code className="font-mono text-xs font-semibold">{s.tool}</code>
              <Badge>{SRC[s.source]}</Badge>
              {!s.ok && <Badge className="bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200">no result</Badge>}
            </div>
            <p className="mt-1 break-words text-xs text-muted-foreground"><span className="font-medium">in:</span> {s.input}</p>
            <p className="break-words text-xs"><span className="font-medium">out:</span> {s.output}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
