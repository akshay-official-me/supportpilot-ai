import { test, expect } from "@playwright/test";
import { signIn } from "./helpers";

test("landing page leads to a one-click demo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: /demo/i }).first().click();
  await expect(page).toHaveURL(/signin/);
});
test("unauthenticated app redirects to sign-in", async ({ page }) => {
  await page.goto("/app/inbox/");
  await expect(page).toHaveURL(/signin/, { timeout: 15_000 });
});
test("sign in, run the agent, approve, see it in audit, and it persists", async ({ page }) => {
  await signIn(page);
  await expect(page.getByText("Getting started")).toBeVisible();
  await page.getByRole("button", { name: "Start exploring" }).click().catch(() => {});
  await page.goto("/app/inbox/?t=T-02");
  await expect(page.getByText(/Proposed action/i).first()).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: /^Approve/ }).first().click();
  await expect(page.getByText(/approved/i).first()).toBeVisible();
  await page.goto("/app/audit/");
  await expect(page.getByRole("cell", { name: "T-02" }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("cell", { name: "T-02" }).first()).toBeVisible();
});
test("viewer role cannot approve", async ({ page }) => {
  await signIn(page);
  await page.goto("/app/settings/");
  await page.getByLabel("Viewing as").selectOption({ label: "Tomás Vidal · QA reviewer" });
  await page.goto("/app/inbox/?t=T-03");
  await expect(page.getByText(/read-only/i).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: /^Approve/ })).toHaveCount(0);
});
test("every page loads without console errors", async ({ page }) => {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await signIn(page);
  for (const p of ["inbox", "knowledge", "analytics", "evals", "audit", "team", "integrations", "billing", "settings"]) {
    await page.goto(`/app/${p}/`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(errs).toEqual([]);
});
test("command palette opens with Ctrl+K and navigates", async ({ page }) => {
  await signIn(page);
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search pages, tickets and actions").fill("analytics");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/analytics/);
});
test("inbox search, bulk select and CSV export", async ({ page }) => {
  await signIn(page);
  await page.goto("/app/inbox/");
  await page.getByRole("searchbox").or(page.getByPlaceholder(/search/i)).first().fill("blanket");
  await page.getByRole("checkbox").nth(1).check();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: /CSV/ }).first().click();
  expect((await dl).suggestedFilename()).toMatch(/\.csv$/);
});
