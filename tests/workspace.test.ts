import { describe, expect, it } from "vitest";
import { seedState } from "@/lib/seed";
import { analyze } from "@/lib/analytics";
import { can, parseState } from "@/lib/db";
import { defaultFilters, filterTickets, toCsv, viewCounts } from "@/lib/inbox";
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
    expect(a.total).toBe(40);
    expect(a.perDay.length).toBe(14);
    expect(a.automationRate).toBeGreaterThan(0);
    expect(a.outcomes.reduce((x, o) => x + o.n, 0)).toBeGreaterThan(0);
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
