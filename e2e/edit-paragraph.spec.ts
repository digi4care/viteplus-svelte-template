import { expect, test } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openBlockEditor } from "./editor-helpers";

function readParagraphBlockId(postId: number): unknown {
  const dataDir = process.env.BLOG_DATA_DIR!;
  const dbPath = path.join(dataDir, "blog.db");
  const database = new DatabaseSync(dbPath);
  const row = database
    .prepare("SELECT document_json FROM post_documents WHERE post_id = ?")
    .get(postId) as { document_json: string } | undefined;
  database.close();
  if (!row) return undefined;
  const parsed = JSON.parse(row.document_json) as { blocks?: Array<{ id?: unknown }> };
  return parsed.blocks?.[0]?.id;
}

test("editing the initial paragraph autosaves and persists after reload", async ({ page }) => {
  await page.goto("/posts");
  await page.getByRole("link", { name: "New article" }).click();

  await expect(page).toHaveURL(/\/posts\/new\/?$/);

  const title = `Paragraph edit ${Date.now()}`;
  await page.getByRole("textbox", { name: /title/i }).fill(title);
  await page.getByRole("button", { name: /create|save|submit|draft/i }).click({ force: true });

  await expect(page).toHaveURL(/\/posts\/[1-9][0-9]*\/?$/);

  const postId = Number(page.url().match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  const initialBlockId = readParagraphBlockId(postId);
  expect(initialBlockId).toBeTruthy();

  const paragraphText = `Paragraph text ${Date.now()}`;
  const paragraph = await openBlockEditor(page, 1);

  await page.waitForLoadState("networkidle");

  const responsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      /\/posts\/[1-9][0-9]*\/?$/.test(response.url()) &&
      response.status() === 200,
  );

  await paragraph.fill(paragraphText);

  const response = await responsePromise;
  const body = (await response.json()) as {
    version: number;
    document: {
      version: number;
      blocks: Array<{ id?: unknown; type?: unknown; segments?: Array<{ text?: unknown }> }>;
    };
  };
  expect(typeof body.version).toBe("number");
  expect(Number.isInteger(body.version)).toBe(true);
  expect(body.version).toBeGreaterThan(0);
  expect(body.document.blocks[0]?.segments?.[0]?.text).toBe(paragraphText);

  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({ timeout: 10_000 });

  await page.reload();

  await expect(await openBlockEditor(page, 1)).toHaveValue(paragraphText, {
    timeout: 10_000,
  });

  const reloadedBlockId = readParagraphBlockId(postId);
  expect(reloadedBlockId).toBeTruthy();
  expect(reloadedBlockId).toBe(initialBlockId);
});
