import { describe, expect, it } from "vitest";
import { seedState } from "@/lib/seed";
import { analyze } from "@/lib/analytics";
import { can, parseState } from "@/lib/db";
import { defaultFilters, filterTickets, slaDueMs, stepOutput, toCsv, viewCounts } from "@/lib/inbox";
import { sourcesFor } from "@/lib/sources";

describe("seeded workspace", () => {
  it("is believable and survives a JSON round trip", async () => {
    const s = await seedState();
    expect(s.order.length).toBe(40);
    expect(s.members.length).toBe(5);
    expect(s.audit.length).toBeGreaterThan(20);
    const back = parseState(JSON.stringify(s));
    expect(back.order).toEqual(s.order);
  });
  it("has 12 open tickets in the default view and sorted audit ids", async () => {
    const s = await seedState();
    const open = filterTickets(s, defaultFilters());
    expect(open.length).toBeGreaterThanOrEqual(12);
    expect(s.audit.map((a) => a.id)).toEqual(s.audit.map((_, i) => i + 1));
    expect(Object.values(viewCounts(s)).length).toBeGreaterThan(0);
  });
  it("computes analytics from the data", async () => {
    const s = await seedState();
    const a = analyze(s, 14);
    expect(a.allTime).toBe(40);
    expect(a.total).toBe(39);
    expect(a.perDay.length).toBe(14);
    expect(a.automationRate).toBeGreaterThan(0);
    expect(a.outcomes.reduce((x, o) => x + o.n, 0)).toBeGreaterThan(0);
  });
  it("applies the date range to every figure", async () => {
    const s = await seedState();
    for (const days of [7, 14]) {
      const a = analyze(s, days);
      const sum = (r: { n: number }[]) => r.reduce((x, o) => x + o.n, 0);
      expect(a.perDay.reduce((x, d) => x + d.created, 0)).toBe(a.total);
      expect(a.perDay.reduce((x, d) => x + d.resolved, 0)).toBe(a.resolved);
      expect(sum(a.byIntent)).toBe(a.total);
      expect(sum(a.outcomes)).toBe(a.total);
      expect(a.agents.reduce((x, g) => x + g.handled, 0)).toBe(a.decided);
      expect(a.oneClick + a.edited + a.handoffs + a.rejected).toBe(a.decided);
    }
    expect(analyze(s, 7).total).toBeLessThan(analyze(s, 14).total);
    expect(analyze(s, 7).decided).toBeLessThan(analyze(s, 14).decided);
  });
  it("sorts the inbox by due time and updates the trace after a decision", async () => {
    const s = await seedState();
    const list = filterTickets(s, defaultFilters()).filter((t) => !t.decision);
    expect(list[0].id).toBe("T-06");
    expect(list.map(slaDueMs)).toEqual(list.map(slaDueMs).sort((a, b) => a - b));
    const t = s.tickets["T-01"], draft = t.run!.steps.find((x) => x.tool === "draft_reply")!;
    expect(stepOutput(draft, t)).toMatch(/Waiting/);
    expect(stepOutput(draft, { ...t, status: "resolved", decision: { status: "approved", at: t.createdAt, by: "m-priya", reply: "ok", kind: "refund", edited: false } }, "Priya Raman")).toMatch(/^Approved by Priya Raman/);
  });
  it("derives citations for a run", async () => {
    const s = await seedState();
    const t = Object.values(s.tickets).find((x) => x.run && x.run.orderId)!;
    expect(sourcesFor(t, t.run!).length).toBeGreaterThan(0);
  });
});
describe("permissions and csv", () => {
  it("gates actions by role", () => {
    expect(can("viewer", "approve")).toBe(false);
    expect(can("agent", "approve")).toBe(true);
    expect(can("agent", "manage-team")).toBe(false);
    expect(can("admin", "reset")).toBe(true);
  });
  it("neutralises spreadsheet formulas", () => {
    expect(toCsv([{ a: "=SUM(1)", b: "ok, fine" }])).toContain("'=SUM(1)");
    expect(toCsv([{ a: "=1", b: "x,y" }])).toContain('"x,y"');
  });
});
