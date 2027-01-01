import { expect, test, type APIRequestContext } from "@playwright/test";

// The suite shares one database, so earlier tests leave drafts behind.
// Delete every persisted post through the app's own bulk action so the
// empty state can be observed.
async function clearAllPosts(request: APIRequestContext): Promise<void> {
  // The dashboard paginates (5 rows per page), so repeat until no ids remain.
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const html = await (await request.get("/posts")).text();
    const ids = [
      ...new Set([...html.matchAll(/href="\/posts\/([1-9][0-9]*)"/g)].map((m) => Number(m[1]))),
    ];
    if (ids.length === 0) return;
    const response = await request.post("/posts/actions", {
      data: { action: "delete", ids },
    });
    expect(response.status()).toBe(200);
  }
  throw new Error("clearAllPosts did not empty the dashboard");
}

test("root shows the Home writing overview", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/?$/);
  await expect(page.getByRole("heading", { name: "Writing overview" })).toBeVisible();
});

test("posts dashboard empty state shows heading, empty message, and New article link", async ({
  page,
  request,
}) => {
  await clearAllPosts(request);
  await page.goto("/posts");

  await expect(page.getByRole("heading", { name: "Articles", level: 2 })).toBeVisible();
  await expect(page.getByText(/nothing here yet/i)).toBeVisible();
  await expect(page.getByRole("link", { name: "Create your first draft" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create your first draft" })).toHaveAttribute(
    "href",
    /\/posts\/new/,
  );
});
