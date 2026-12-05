import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { signIn } from "./helpers";

const axe = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
type R = { violations: { id: string; nodes: { target: string[] }[] }[] };
for (const scheme of ["light", "dark"] as const) for (const width of [1280, 360]) {
  test(`axe: 0 violations, ${scheme} ${width}px, all pages`, async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "axe runs in Chromium only");
    const page = await browser.newPage({ baseURL: "http://localhost:4391", reducedMotion: "reduce", colorScheme: scheme, viewport: { width, height: 900 } });
    await page.addInitScript((s) => localStorage.setItem("theme", s), scheme);
    await signIn(page);
    for (const p of ["/", "/signin/", "/app/", "/app/inbox/?t=T-02", "/app/knowledge/", "/app/analytics/", "/app/evals/", "/app/audit/", "/app/team/", "/app/integrations/", "/app/billing/", "/app/settings/"]) {
      await page.goto(p);
      await expect(page.getByRole("heading").first()).toBeVisible();
      if (p.includes("?t=")) {
        await expect(page.getByText(/Proposed action/i).first()).toBeVisible({ timeout: 20_000 });
        await expect(page.getByText("Sources used").first()).toBeVisible({ timeout: 20_000 });
      }
      await page.addScriptTag({ content: axe });
      const r = await page.evaluate(() => (window as unknown as { axe: { run: (d: Document, o: unknown) => Promise<R> } }).axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] }));
      expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`), p).toEqual([]);
      if (width === 360) expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `no horizontal scroll ${p}`).toBe(true);
    }
    await page.close();
  });
}
