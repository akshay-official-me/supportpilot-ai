import { test, expect } from "@playwright/test";
import fs from "node:fs";

const axe = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
for (const scheme of ["light", "dark"] as const) for (const width of [1280, 360]) {
  test(`axe: 0 violations, ${scheme} ${width}px, all tabs`, async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "axe runs in Chromium only");
    const page = await browser.newPage({ baseURL: "http://localhost:4391", colorScheme: scheme, viewport: { width, height: 900 } });
    await page.addInitScript((s) => localStorage.setItem("theme", s), scheme);
    await page.goto("/");
    await page.getByRole("button", { name: /Return my blanket/ }).click();
    await expect(page.getByText("Proposed action: needs your approval")).toBeVisible();
    for (const tab of [null, "Audit log", "Evals", "Cost"]) {
      if (tab) await page.getByRole("tab", { name: new RegExp(tab) }).click();
      if (tab === "Evals") await page.getByRole("button", { name: "Run evals" }).click();
      await page.addScriptTag({ content: axe });
      const r = await page.evaluate(() => (window as unknown as { axe: { run: (d: Document, o: unknown) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } }).axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] }));
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`), `${tab ?? "Tickets"}`).toEqual([]);
    }
    await page.close();
  });
}
