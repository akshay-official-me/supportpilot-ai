import { money, niceDay } from "./tools";
// The log stores short machine words; these turn them into what a person would say. Display and export only.
const THING: Record<string, string> = { refund: "refund", cancel: "cancellation", reply: "reply", escalate: "hand-off to a person" };
const EVENT: Record<string, string> = {
  "agent run": "AI drafted a reply", "workspace created": "Sample workspace set up", "decision undone": "Undid a decision", "reopened": "Reopened the ticket",
  "note added": "Added a note", "assigned": "Assigned the ticket", "closed": "Closed without a reply", "analytics exported": "Exported analytics",
  "integration connected": "Connected an integration", "integration disconnected": "Disconnected an integration", "API key created": "Created an API key",
  "API key revoked": "Revoked an API key", "teammate invited": "Invited a teammate", "teammate removed": "Removed a teammate", "role changed": "Changed a role",
  "workspace renamed": "Renamed the workspace", "FAQ added": "Added a help answer", "FAQ edited": "Edited a help answer", "FAQ deleted": "Deleted a help answer",
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function eventLabel(event: string): string {
  const decided = /^(approved|rejected) (refund|cancel|reply|escalate)$/.exec(event);
  return decided ? `${cap(decided[1])} the ${THING[decided[2]]}` : EVENT[event] ?? cap(event);
}
const amount = (s: string) => s.replace(/\$(\d+(?:\.\d+)?)/g, (_, n) => money(Number(n)));
export function detailLabel(event: string, detail: string): string {
  if (/^(approved|rejected) /.test(event)) return amount(detail).split(", ").map((p) => (p === "no order" ? "No order" : /^AF-\d+$/.test(p) ? `Order ${p}` : cap(p))).join(" · ");
  if (event === "agent run") return amount(detail).replace(/^demo · /, "Demo rules · ").replace(/^live · /, "Your model · ").replace(/proposed (refund|cancel|reply|escalate)/, (_, k) => `Proposed: ${THING[k]}`);
  if (event === "workspace created") return "Made-up sample data";
  return cap(detail.replace(/^bulk, /, "Several at once: "));
}
/** "Dec 1, 2026, 09:30" (UTC): the same date wording as everywhere else. */
export const niceStamp = (iso: string) => `${niceDay(iso.slice(0, 10))}, ${iso.slice(11, 16)}`;
