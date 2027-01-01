import { expect, test } from "@playwright/test";

test("malformed post id returns 404", async ({ page }) => {
  const response = await page.goto("/posts/abc");

  expect(response?.status()).toBe(404);
});

test("valid but missing post id returns 404", async ({ page }) => {
  const response = await page.goto("/posts/999999");

  expect(response?.status()).toBe(404);
  await expect(page.getByText("Post not found")).toBeVisible();
});
