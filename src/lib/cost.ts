// Example cost model. Every number is an editable ASSUMPTION, not a measurement.
export type CostInputs = { tickets: number; humanCost: number; automation: number; tokensIn: number; tokensOut: number; priceIn: number; priceOut: number; reviewMinutes: number; agentHourly: number };
export const DEFAULT_COST: CostInputs = { tickets: 5000, humanCost: 4.5, automation: 40, tokensIn: 3000, tokensOut: 400, priceIn: 0.15, priceOut: 0.6, reviewMinutes: 0.5, agentHourly: 20 };

export function estimate(i: CostInputs) {
  const llm = (i.tokensIn / 1e6) * i.priceIn + (i.tokensOut / 1e6) * i.priceOut; // $ per AI-handled ticket
  const review = (i.reviewMinutes / 60) * i.agentHourly; // human approval time per AI-handled ticket
  const aiTicket = llm + review;
  const handled = Math.round((i.tickets * i.automation) / 100);
  const before = i.tickets * i.humanCost;
  const after = (i.tickets - handled) * i.humanCost + handled * aiTicket;
  return { llm, review, aiTicket, handled, before, after, saving: before - after };
}

/** Validate a numeric field; returns null if invalid. */
export function parseNum(s: string, min: number, max: number): number | null {
  if (s.trim() === "") return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
