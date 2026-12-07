"use client";
import { PageHeader } from "@/components/kit/ui";
import { EvalPanel } from "../panels";
export function EvalsPage() {
  return <><PageHeader title="Evals" sub="Test the agent on hand-labeled tickets before you change a rule or switch models. This runs the offline demo agent only." /><EvalPanel /></>;
}
