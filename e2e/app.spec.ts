import { test, expect } from "@playwright/test";
import { signIn } from "./helpers";

test("landing page leads to a one-click demo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: /demo/i }).first().click();
  await expect(page).toHaveURL(/signin/);
});
test("the landing page lets a visitor approve, and the rule outcomes fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Approve $89.00 refund" }).click();
  await expect(page.getByText("Approved by you")).toBeVisible();
  await expect(page.getByText("Held for a senior rep")).toBeVisible();
  const them = await page.getByText("Held for a senior rep").boundingBox();
  expect(them!.x + them!.width).toBeLessThanOrEqual(360);
});
test("Approve is on the first screen, the reply is not clipped, and the trace follows the decision", async ({ page }) => {
  for (const [width, height] of [[360, 740], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    if (width === 360) await signIn(page);
    await page.goto("/app/inbox/?t=T-01");
    const bar = page.getByRole("region", { name: "Decision bar" });
    await expect(bar.getByRole("button", { name: /^Approve/ })).toBeEnabled({ timeout: 20_000 });
    await expect(bar.getByRole("button", { name: /^Approve/ })).toBeInViewport({ ratio: 1 });
    expect(await page.locator("#reply").evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  }
  await page.getByRole("button", { name: /^Approve/ }).click();
  await expect(page.getByText(/Approved by Priya Raman \(simulated/)).toBeVisible();
  await expect(page.getByText("Waiting for a person to approve it")).toHaveCount(0);
});
test("unauthenticated app redirects to sign-in", async ({ page }) => {
  await page.goto("/app/inbox/");
  await expect(page).toHaveURL(/signin/, { timeout: 15_000 });
});
test("sign in, run the agent, approve, see it in audit, and it persists", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("button", { name: /^Tour \d\/5/ })).toBeVisible();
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
test("the first screen is the inbox with plain agent step names, and filters sit behind one control", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("region", { name: "Ticket list" })).toBeVisible();
  await expect(page.getByText("Read the ticket").first()).toBeVisible();
  await expect(page.getByText("Found order AF-48206").first()).toBeVisible();
  await expect(page.getByText(/classify_intent|lookup_order|check_policy|draft_reply/)).toHaveCount(0);
  await expect(page.getByLabel("Sort tickets")).toHaveCount(0);
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("button", { name: /^Resolved/ }).click();
  await expect(page.getByRole("region", { name: "Ticket list" }).getByText("Resolved").first()).toBeVisible();
  await page.goto("/app/evals/");
  await expect(page.getByText("tickets with the right intent and action")).toBeVisible();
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
  await expect(page.getByRole("region", { name: "Ticket list" })).toBeVisible();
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

test("the audit log reads as cards on a phone, in plain words", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await signIn(page);
  await page.goto("/app/audit/");
  const list = page.getByRole("list", { name: "Audit log, newest first" });
  await expect(list).toBeVisible();
  await expect(page.getByRole("table")).toBeHidden();
  expect(await list.innerText()).not.toMatch(/workspace created|approved (escalate|reply|refund)|\d{4}-\d\d-\d\d/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test("saved dark mode survives repeated reloads with no script errors", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  const first = await page.goto("/");
  expect(first?.headers()["content-security-policy"]).toContain("script-src"); // tested under the live policy
  for (let i = 0; i < 40; i++) {
    await page.reload();
    await page.waitForTimeout(100);
    expect(errors).toEqual([]);
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  }
});

test("dark mode stays even when React has to re-render the page", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.route(/:4693\/$/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace(">Open demo</a>", ">Open demo now</a>") });
  });
  await page.goto("/");
  await expect.poll(() => errors.length).toBeGreaterThan(0); // the forced mismatch really happened
  await expect(page.getByRole("link", { name: "Open demo", exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(errors.filter((e) => !e.includes("#418"))).toEqual([]); // only the mismatch we forced
});
