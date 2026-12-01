// Sample plans for the demo billing page. Invented prices; nothing is charged anywhere.
export type Plan = { id: string; name: string; price: number; seats: number; tickets: number; blurb: string; features: string[] };
export const PLANS: Plan[] = [
  { id: "starter", name: "Starter", price: 29, seats: 3, tickets: 500, blurb: "For a small shop answering its own inbox.", features: ["500 AI-drafted tickets / month", "3 seats", "Knowledge base + macros", "Audit log, 30 days"] },
  { id: "growth", name: "Growth", price: 99, seats: 10, tickets: 3000, blurb: "For a team with SLAs and a weekly review.", features: ["3,000 AI-drafted tickets / month", "10 seats, roles", "SLA views + analytics", "Evals before rule changes", "Audit log, 1 year"] },
  { id: "scale", name: "Scale", price: 299, seats: 25, tickets: 15000, blurb: "For high volume and stricter controls.", features: ["15,000 AI-drafted tickets / month", "25 seats, QA reviewer role", "API keys + webhooks", "SSO (not in this demo)", "Audit log, unlimited"] },
];
export const CURRENT_PLAN = "growth";
