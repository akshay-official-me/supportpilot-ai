import { describe, expect, it } from "vitest";
import { detailLabel, eventLabel, niceStamp } from "@/lib/audit-labels";
import { seedState } from "@/lib/seed";

describe("audit wording", () => {
  it("says what happened in plain words", () => {
    expect(eventLabel("approved escalate")).toBe("Approved the hand-off to a person");
    expect(eventLabel("workspace created")).toBe("Sample workspace set up");
    expect(detailLabel("approved refund", "reply edited, $89, AF-48201")).toBe("Reply edited · $89.00 · Order AF-48201");
    expect(niceStamp("2026-12-01T09:30:00.000Z")).toBe("Dec 1, 2026, 09:30");
  });
  it("leaves no raw event word in the sample log", async () => {
    const { audit } = await seedState();
    for (const a of audit) expect(eventLabel(a.event)).toMatch(/^[A-Z]/);
    for (const a of audit) expect(eventLabel(a.event)).not.toMatch(/ (escalate|cancel)$/);
  });
});
