import { expect, test } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

function readDocument(postId: number): unknown {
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

test("adding a heading block autosaves and persists after reload", async ({ page }) => {
  await page.goto("/posts");
  await page.getByRole("link", { name: "New draft" }).click();

  await expect(page).toHaveURL(/\/posts\/new\/?$/);

  const title = `Heading edit ${Date.now()}`;
  await page.getByRole("textbox", { name: /title/i }).fill(title);
  await page.getByRole("button", { name: /create|save|submit|draft/i }).click({ force: true });

  await expect(page).toHaveURL(/\/posts\/[1-9][0-9]*\/?$/);

  const postId = Number(page.url().match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  const initialDocument = readDocument(postId) as {
    blocks?: Array<{ id?: unknown; type?: unknown }>;
  };
  const initialParagraphId = initialDocument?.blocks?.[0]?.id;
  expect(initialParagraphId).toBeTruthy();

  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: /add block/i }).click();

  const typeSelect = page.getByRole("combobox", { name: /block 2 type/i });
  await expect(typeSelect).toBeVisible({ timeout: 10_000 });
  await typeSelect.selectOption("heading");

  const headingText = `Heading text ${Date.now()}`;
  const content = page.getByRole("textbox", { name: /block 2 content/i });
  await expect(content).toBeVisible({ timeout: 10_000 });

  const responsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      /\/posts\/[1-9][0-9]*\/?$/.test(response.url()) &&
      response.status() === 200,
  );

  await content.fill(headingText);

  const response = await responsePromise;
  expect(response.status()).toBe(200);

  await page.reload();

  await expect(page.getByRole("heading", { name: headingText })).toBeVisible({ timeout: 10_000 });

  const reloadedDocument = readDocument(postId) as {
    blocks?: Array<{ id?: unknown; type?: unknown; text?: unknown; content?: unknown }>;
  };
  const blocks = reloadedDocument?.blocks ?? [];
  expect(blocks.length).toBeGreaterThanOrEqual(2);
  expect(blocks[0]?.id).toBe(initialParagraphId);
  expect(blocks[0]?.type).toBe("paragraph");
  const headingBlock = blocks[1];
  expect(headingBlock?.type).toBe("heading");
  const headingBlockId = headingBlock?.id;
  expect(headingBlockId).toBeTruthy();

  const persistedHeadingText =
    (headingBlock as { text?: unknown })?.text ?? (headingBlock as { content?: unknown })?.content;
  expect(persistedHeadingText).toBe(headingText);
});
