import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("/"); await page.evaluate(() => localStorage.clear()); await page.reload(); });

test("value in 30s: ticket → trace → approve refund → audit", async ({ page }) => {
  await expect(page.locator("h1")).toContainText("person approves every refund");
  await expect(page.getByText("Try it in 30 seconds")).toBeVisible();
  await page.getByRole("button", { name: /Return my blanket/ }).click();
  const trace = page.getByRole("region", { name: /Agent steps/ });
  await expect(trace).toContainText("lookup_order");
  await expect(trace).toContainText("check_policy");
  await expect(page.getByText("Proposed action: needs your approval")).toBeVisible();
  await expect(page.getByText(/rule-based, no LLM/i).first()).toBeVisible();
  await page.getByRole("button", { name: "Approve refund & send" }).click();
  await expect(page.getByText("Decision recorded")).toBeVisible();
  await page.getByRole("tab", { name: /Audit log/ }).click();
  await expect(page.getByRole("cell", { name: "approved refund" })).toBeVisible();
  await page.reload();
  await page.getByRole("tab", { name: /Audit log/ }).click();
  await expect(page.getByRole("cell", { name: "approved refund" })).toBeVisible();
});

test("refund amount is validated before approval", async ({ page }) => {
  await page.getByRole("button", { name: /Return my blanket/ }).click();
  await page.getByLabel(/Amount \(USD/).fill("500");
  await page.getByRole("button", { name: "Approve refund & send" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("not more than the order total");
  await expect(page.getByText("Decision recorded")).toHaveCount(0);
});

test("over-limit refund and legal threat escalate, never refund", async ({ page }) => {
  await page.getByRole("button", { name: /Bag return/ }).click();
  await expect(page.getByText("Hand off to a human").first()).toBeVisible();
  await page.getByRole("button", { name: /This is unacceptable/ }).click();
  await expect(page.getByRole("button", { name: "Confirm hand-off" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Approve refund/ })).toHaveCount(0);
});

test("custom ticket: validation, XSS-safe rendering", async ({ page }) => {
  await page.getByRole("button", { name: "Add and run" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("Write the customer's message first");
  await page.getByLabel("Subject").fill("<img src=x onerror=window.__xss=1>");
  await page.getByLabel(/^Message/).fill("<script>window.__xss=1</script> How long does shipping take?");
  await page.getByRole("button", { name: "Add and run" }).click();
  await expect(page.getByText("Proposed action: needs your approval")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  expect(await page.locator("main img[src='x']").count()).toBe(0);
});

test("evals and cost panels work and label themselves honestly", async ({ page }) => {
  await page.getByRole("tab", { name: "Evals" }).click();
  await expect(page.getByText("No results yet")).toBeVisible();
  await page.getByRole("button", { name: "Run evals" }).click();
  await expect(page.getByText("Intent accuracy")).toBeVisible();
  await expect(page.getByText("Unsafe refunds/cancels")).toBeVisible();
  await page.getByRole("tab", { name: "Cost" }).click();
  await expect(page.getByText("EXAMPLE, not measured")).toBeVisible();
  await page.getByLabel("Tickets per month").fill("abc");
  await expect(page.locator("main [role=alert]")).toContainText("Fix the highlighted fields");
  await page.getByLabel("Tickets per month").fill("1000");
  await expect(page.getByText(/Example difference/)).toBeVisible();
});

test("live mode without a key shows a clear error; key is never stored", async ({ page }) => {
  await page.getByRole("radio", { name: /own key/i }).click();
  await page.getByRole("button", { name: /Return my blanket/ }).click();
  await page.getByRole("button", { name: "Run with my key" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("Enter your API key");
  await page.getByLabel("API key").fill("sk-test-secret-123");
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
  expect(stored).not.toContain("sk-test-secret-123");
});

test("live mode: provider failure is shown, with retry", async ({ page }) => {
  await page.route("https://api.openai.com/**", (r) => r.fulfill({ status: 401, body: '{"error":"bad key"}' }));
  await page.getByRole("radio", { name: /own key/i }).click();
  await page.getByLabel("API key").fill("sk-fake");
  await page.getByRole("button", { name: /Return my blanket/ }).click();
  await page.getByRole("button", { name: "Run with my key" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("check your API key");
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});

test("live mode: mocked model drives the same trace", async ({ page }) => {
  let n = 0;
  await page.route("https://api.openai.com/**", (r) => {
    n++;
    const content = n === 1 ? '{"intent":"return_refund","orderId":"AF-48201","confidence":0.95}' : "Hi Maya, your refund is on its way. Alder & Finch Support";
    return r.fulfill({ json: { choices: [{ message: { content } }] } });
  });
  await page.getByRole("radio", { name: /own key/i }).click();
  await page.getByLabel("API key").fill("sk-fake");
  await page.getByRole("button", { name: /Return my blanket/ }).click();
  await page.getByRole("button", { name: "Run with my key" }).click();
  await expect(page.getByRole("region", { name: /Agent steps/ })).toContainText("Live LLM");
  await expect(page.getByLabel(/Draft reply/)).toHaveValue(/refund is on its way/);
});

test("theme toggle + 360px has no horizontal overflow + targets >= 44px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole("button", { name: /switch to dark mode/i }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: /Return my blanket/ }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const small = await page.evaluate(() => [...document.querySelectorAll("button, a, input, select, textarea, [role=tab]")]
    .filter((e) => !e.closest(".sr-only") && !(e as HTMLElement).classList.contains("sr-only")).map((e) => ({ t: (e.textContent || e.id || "").slice(0, 25), h: e.getBoundingClientRect().height, w: e.getBoundingClientRect().width }))
    .filter((r) => r.h > 0 && (r.h < 43.5 || r.w < 43.5)));
  expect(small).toEqual([]);
});
