import { expect, test } from "@playwright/test";

test("new draft flow creates a persisted draft", async ({ page }) => {
  await page.goto("/posts");
  await page.getByRole("link", { name: "New article" }).click();

  await expect(page).toHaveURL(/\/posts\/new\/?$/);

  const title = `New draft ${Date.now()}`;
  await page.getByRole("textbox", { name: /title/i }).fill(title);
  await page.getByRole("button", { name: /create|save|submit|draft/i }).click({ force: true });

  await expect(page).toHaveURL(/\/posts\/[1-9][0-9]*\/?$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await page.goto("/posts");
  await expect(page.getByRole("link", { name: title })).toBeVisible();
});
