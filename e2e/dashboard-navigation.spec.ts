import { expect, test, type APIRequestContext } from "@playwright/test";
import { openBlockEditor } from "./editor-helpers";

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
  // A fresh draft's document row starts at version 4 with one empty paragraph block.
  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 5,
      document: {
        version: 5,
        blocks: [{ type: "paragraph", id: "seed-block-1", segments: [{ text }] }],
      },
    },
    headers: { "content-type": "application/json" },
  });
  expect(saveResponse.status()).toBe(200);
}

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

test("posts dashboard empty state offers a New article action", async ({ page, request }) => {
  await clearAllPosts(request);
  await page.goto("/posts");

  await expect(page.getByText(/nothing here yet/i)).toBeVisible();
  const newDraft = page.getByRole("link", { name: "Create your first draft" });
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
  await expect(await openBlockEditor(page, 1)).toHaveValue(blockText, {
    timeout: 10_000,
  });
});

test("global navigation links to Articles with an active state and no dead template anchors", async ({
  page,
}) => {
  await page.goto("/posts");

  const nav = page.getByRole("navigation").first();
  const articlesLink = nav.getByRole("link", { name: "Articles", exact: true });
  await expect(articlesLink).toBeVisible();
  await expect(articlesLink).toHaveAttribute("href", /\/posts\/?$/);
  await expect(articlesLink).toHaveAttribute("aria-current", "page");

  // Dead template fragment anchors are gone from the navigation.
  for (const link of await nav.getByRole("link").all()) {
    await expect(link).not.toHaveAttribute("href", /^#/);
  }

  // The app name/brand still links back to the app home.
  await expect(page.getByRole("link", { name: "Draftroom" })).toBeVisible();
});

test("Articles navigation stays live on the editor and Editor is marked active", async ({
  page,
  request,
}) => {
  const postId = await createDraft(request, `Nav editor draft ${Date.now()}`);

  await page.goto(`/posts/${postId}`);

  const nav = page.getByRole("navigation").first();
  const articlesLink = nav.getByRole("link", { name: "Articles", exact: true });
  await expect(articlesLink).toBeVisible();
  await expect(articlesLink).toHaveAttribute("href", /\/posts\/?$/);
  await expect(articlesLink).not.toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "Editor", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (const link of await nav.getByRole("link").all()) {
    await expect(link).not.toHaveAttribute("href", /^#/);
  }
});
