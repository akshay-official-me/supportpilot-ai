import { expect, type Page } from "@playwright/test";
export async function signIn(page: Page, who = "Priya Raman") {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`Continue as ${who}`) }).click();
  await expect(page).toHaveURL(/\/app\/$/, { timeout: 30_000 });
}
