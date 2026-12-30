import { expect, test, type APIRequestContext } from "@playwright/test";

// Seeds a draft through the app's own form action and document API so the
// dashboard row under test is a real persisted post.
async function createDraft(request: APIRequestContext, title: string): Promise<number> {
  const response = await request.post("/posts/new", { form: { title } });
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { location?: string };
  const postId = Number(body.location?.match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);
  return postId;
}

async function setBlockText(
  request: APIRequestContext,
  postId: number,
  text: string,
): Promise<void> {
  // A fresh draft's document row starts at version 3 with one empty paragraph block.
  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 3,
      document: { version: 3, blocks: [{ type: "paragraph", id: "seed-block-1", text }] },
    },
    headers: { "content-type": "application/json" },
  });
  expect(saveResponse.status()).toBe(200);
}

test("posts dashboard empty state offers a New draft action", async ({ page }) => {
  await page.goto("/posts");

  const emptyMessage = page.getByText(/Your drafts will appear here/i);
  await expect(emptyMessage).toBeVisible();

  const emptyState = emptyMessage.locator("xpath=..");
  const newDraft = emptyState.getByRole("link", { name: "New draft" });
  await expect(newDraft).toBeVisible();
  await expect(newDraft).toHaveAttribute("href", /\/posts\/new/);
});

test("existing draft can be reopened from the dashboard by clicking its title", async ({
  page,
  request,
}) => {
  const title = `Reopen draft ${Date.now()}`;
  const blockText = `Reopen paragraph ${Date.now()}`;
  const postId = await createDraft(request, title);
  await setBlockText(request, postId, blockText);

  await page.goto("/posts");

  const draftLink = page.getByRole("link", { name: title });
  await expect(draftLink).toBeVisible();
  await expect(draftLink).toHaveAttribute("href", new RegExp(`^/posts/${postId}([/?#]|$)`));

  await draftLink.click();

  await expect(page).toHaveURL(new RegExp(`/posts/${postId}/?$`));
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByRole("textbox", { name: /block 1 content/i })).toHaveValue(blockText, {
    timeout: 10_000,
  });
});

test("global navigation links to Posts with an active state and no dead template anchors", async ({
  page,
}) => {
  await page.goto("/posts");

  const nav = page.getByRole("navigation").first();
  const postsLink = nav.getByRole("link", { name: "Posts", exact: true });
  await expect(postsLink).toBeVisible();
  await expect(postsLink).toHaveAttribute("href", /\/posts\/?$/);
  await expect(postsLink).toHaveAttribute("aria-current", "page");

  // Dead template fragment anchors are gone from the navigation.
  for (const link of await nav.getByRole("link").all()) {
    await expect(link).not.toHaveAttribute("href", /^#/);
  }

  // The app name/brand still links back to the app home.
  await expect(nav.locator('a[href="/"]').first()).toBeVisible();
});

test("Posts navigation stays live and active on the editor", async ({ page, request }) => {
  const postId = await createDraft(request, `Nav editor draft ${Date.now()}`);

  await page.goto(`/posts/${postId}`);

  const nav = page.getByRole("navigation").first();
  const postsLink = nav.getByRole("link", { name: "Posts", exact: true });
  await expect(postsLink).toBeVisible();
  await expect(postsLink).toHaveAttribute("href", /\/posts\/?$/);
  await expect(postsLink).toHaveAttribute("aria-current", "page");
  for (const link of await nav.getByRole("link").all()) {
    await expect(link).not.toHaveAttribute("href", /^#/);
  }
});
