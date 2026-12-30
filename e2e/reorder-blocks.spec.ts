import { expect, test } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Page, Response } from "@playwright/test";

function readDocument(
  postId: number,
):
  | { version?: number; blocks?: Array<{ id?: unknown; type?: unknown; text?: unknown }> }
  | undefined {
  const dataDir = process.env.BLOG_DATA_DIR!;
  const dbPath = path.join(dataDir, "blog.db");
  const database = new DatabaseSync(dbPath);
  const row = database
    .prepare("SELECT document_json FROM post_documents WHERE post_id = ?")
    .get(postId) as { document_json: string } | undefined;
  database.close();
  if (!row) return undefined;
  return JSON.parse(row.document_json);
}

async function createDraft(page: Page, title: string) {
  await page.goto("/posts");
  await page.getByRole("link", { name: "New draft" }).click();
  await expect(page).toHaveURL(/\/posts\/new\/?$/);

  await page.getByRole("textbox", { name: /title/i }).fill(title);
  await page.getByRole("button", { name: /create|save|submit|draft/i }).click({ force: true });

  await expect(page).toHaveURL(/\/posts\/[1-9][0-9]*\/?$/);
  const postId = Number(page.url().match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);
  return postId;
}

function postResponsePredicate(postId?: number) {
  return (response: Response) =>
    response.request().method() === "POST" &&
    /\/posts\/[1-9][0-9]*\/?$/.test(response.url()) &&
    (postId === undefined || response.url().includes(`/posts/${postId}`)) &&
    response.status() === 200;
}
function postResponseWithBlocksPredicate(postId: number, expectedTexts: readonly string[]) {
  return async (response: Response) => {
    if (response.request().method() !== "POST") return false;
    if (!/\/posts\/[1-9][0-9]*\/?$/.test(response.url())) return false;
    if (!response.url().includes(`/posts/${postId}`)) return false;
    if (response.status() !== 200) return false;
    try {
      const body = (await response.json()) as { document?: { blocks?: Array<{ text?: unknown }> } };
      const texts = body?.document?.blocks?.map((block) => block?.text);
      return (
        Array.isArray(texts) &&
        texts.length === expectedTexts.length &&
        texts.every((text, index) => text === expectedTexts[index])
      );
    } catch {
      return false;
    }
  };
}

test("reorder blocks with keyboard move controls persists order and ids", async ({ page }) => {
  const title = `Reorder blocks ${Date.now()}`;
  const postId = await createDraft(page, title);

  const firstText = `First block ${Date.now()}`;
  const secondText = `Second block ${Date.now()}`;

  await page.waitForLoadState("networkidle");

  const firstContent = page.getByRole("textbox", { name: /block 1 content/i });
  await expect(firstContent).toBeVisible({ timeout: 10_000 });

  let savePromise = page.waitForResponse(postResponsePredicate(postId));
  await firstContent.fill(firstText);
  const firstSave = await savePromise;
  expect(firstSave.status()).toBe(200);
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

  await page.getByRole("button", { name: /add block/i }).click();
  const secondContent = page.getByRole("textbox", { name: /block 2 content/i });
  await expect(secondContent).toBeVisible({ timeout: 10_000 });

  savePromise = page.waitForResponse(
    postResponseWithBlocksPredicate(postId, [firstText, secondText]),
  );
  await secondContent.fill(secondText);
  const secondSave = await savePromise;
  expect(secondSave.status()).toBe(200);
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

  // Reorder: move block 2 above block 1 using the draggable wrapper's keyboard support.
  const dragHandleTwo = page.getByRole("button", { name: "Drag block 2 to reorder" });

  const reorderPromise = page.waitForResponse(
    postResponseWithBlocksPredicate(postId, [secondText, firstText]),
  );
  await dragHandleTwo.focus();
  await dragHandleTwo.press("Space");
  await dragHandleTwo.press("ArrowUp");
  await dragHandleTwo.press("Enter");
  const reorderResponse = await reorderPromise;
  expect(reorderResponse.status()).toBe(200);

  const reorderBody = (await reorderResponse.json()) as {
    document: { blocks: Array<{ id: string; text?: string }> };
  };
  const responseIds = reorderBody.document.blocks.map((block) => block.id);
  const responseTexts = reorderBody.document.blocks.map((block) => block.text);
  expect(responseTexts).toEqual([secondText, firstText]);

  // Visible order must match the persisted response order.
  const visibleTextsBeforeReload = await page
    .getByRole("textbox", { name: /block \d+ content/i })
    .evaluateAll((elements) => elements.map((element) => (element as HTMLTextAreaElement).value));
  expect(visibleTextsBeforeReload).toEqual(responseTexts);

  await page.reload();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

  const visibleTextsAfterReload = await page
    .getByRole("textbox", { name: /block \d+ content/i })
    .evaluateAll((elements) => elements.map((element) => (element as HTMLTextAreaElement).value));
  expect(visibleTextsAfterReload).toEqual([secondText, firstText]);

  const reloadedDocument = readDocument(postId);
  const reloadedIds = (reloadedDocument?.blocks ?? []).map((block) => block.id);
  expect(reloadedIds).toEqual(responseIds);
});

test("reorder blocks by dragging a block handle persists order and ids", async ({ page }) => {
  const title = `Reorder drag ${Date.now()}`;
  const postId = await createDraft(page, title);

  const firstText = `First drag ${Date.now()}`;
  const secondText = `Second drag ${Date.now()}`;

  await page.waitForLoadState("networkidle");

  const firstContent = page.getByRole("textbox", { name: /block 1 content/i });
  await expect(firstContent).toBeVisible({ timeout: 10_000 });

  let savePromise = page.waitForResponse(postResponsePredicate(postId));
  await firstContent.fill(firstText);
  await savePromise;
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

  await page.getByRole("button", { name: /add block/i }).click();
  const secondContent = page.getByRole("textbox", { name: /block 2 content/i });
  await expect(secondContent).toBeVisible({ timeout: 10_000 });

  savePromise = page.waitForResponse(
    postResponseWithBlocksPredicate(postId, [firstText, secondText]),
  );
  await secondContent.fill(secondText);
  await savePromise;
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

  const dragHandleTwo = page.locator("[data-dnd-handle]").nth(1);
  const dragHandleOne = page.locator("[data-dnd-handle]").nth(0);

  const reorderPromise = page.waitForResponse(
    postResponseWithBlocksPredicate(postId, [secondText, firstText]),
  );
  await dragHandleTwo.dragTo(dragHandleOne);
  const reorderResponse = await reorderPromise;
  expect(reorderResponse.status()).toBe(200);

  const reorderBody = (await reorderResponse.json()) as {
    document: { blocks: Array<{ id: string; text?: string }> };
  };
  const responseIds = reorderBody.document.blocks.map((block) => block.id);
  const responseTexts = reorderBody.document.blocks.map((block) => block.text);
  expect(responseTexts).toEqual([secondText, firstText]);

  await page.reload();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

  const visibleTextsAfterReload = await page
    .getByRole("textbox", { name: /block \d+ content/i })
    .evaluateAll((elements) => elements.map((element) => (element as HTMLTextAreaElement).value));
  expect(visibleTextsAfterReload).toEqual([secondText, firstText]);

  const reloadedDocument = readDocument(postId);
  const reloadedIds = (reloadedDocument?.blocks ?? []).map((block) => block.id);
  expect(reloadedIds).toEqual(responseIds);
});
