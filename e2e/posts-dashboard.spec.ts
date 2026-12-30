import { expect, test } from "@playwright/test";

test("root redirects to the posts dashboard", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/posts\/?$/);
});

test("posts dashboard empty state shows heading, empty message, and New draft link", async ({
  page,
}) => {
  await page.goto("/posts");

  await expect(page.getByRole("heading")).toBeVisible();
  await expect(page.getByText(/no (posts|drafts)|empty/i)).toBeVisible();
  await expect(page.getByRole("link", { name: "New draft" })).toBeVisible();
  await expect(page.getByRole("link", { name: "New draft" })).toHaveAttribute(
    "href",
    /\/posts\/new/,
  );
});
