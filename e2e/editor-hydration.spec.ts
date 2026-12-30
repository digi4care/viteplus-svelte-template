import { expect, test } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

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

test("editor controls stay disabled until hydration, then edits persist", async ({ page }) => {
  // Create a draft without holding scripts.
  await page.goto("/posts");
  await page.getByRole("link", { name: "New draft" }).click();
  await expect(page).toHaveURL(/\/posts\/new\/?$/);

  const title = `Hydration edit ${Date.now()}`;
  await page.getByRole("textbox", { name: /title/i }).fill(title);
  await page.getByRole("button", { name: /create|save|submit|draft/i }).click({ force: true });

  await expect(page).toHaveURL(/\/posts\/[1-9][0-9]*\/?$/);
  const postId = Number(page.url().match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);
  const initialBlockId = readParagraphBlockId(postId);
  expect(initialBlockId).toBeTruthy();

  // Hold JavaScript script requests to keep the SSR surface unhydrated.
  let releaseScripts: () => void = () => undefined;
  const scriptsBlocked = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });

  await page.route("**/*", async (route) => {
    if (route.request().resourceType() === "script") {
      await scriptsBlocked;
    }
    await route.continue();
  });

  await page.goto(`/posts/${postId}`, { waitUntil: "commit" });

  const paragraph = page.getByRole("textbox", { name: /block 1 content/i });
  const typeSelect = page.getByRole("combobox", { name: /block 1 type/i });
  const addButton = page.getByRole("button", { name: /add block/i });

  await expect(paragraph).toBeVisible({ timeout: 10_000 });

  // While hydration is held, SSR editor controls must be non-interactive.
  await expect(paragraph).toBeDisabled({ timeout: 10_000 });
  await expect(typeSelect).toBeDisabled({ timeout: 10_000 });
  await expect(addButton).toBeDisabled({ timeout: 10_000 });

  // While hydration is held, the loading status is shown.
  await expect(page.getByText("Preparing editor…").first()).toBeVisible({ timeout: 10_000 });

  // Release scripts and wait for hydration to enable controls.
  releaseScripts();
  await expect(paragraph).toBeEnabled({ timeout: 15_000 });
  await expect(typeSelect).toBeEnabled({ timeout: 15_000 });
  await expect(addButton).toBeEnabled({ timeout: 15_000 });

  // After hydration, the loading status disappears and normal status shows.
  await expect(page.getByText("Preparing editor…").first()).not.toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 15_000 });

  const paragraphText = `Hydration text ${Date.now()}`;

  const responsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      /\/posts\/[1-9][0-9]*\/?$/.test(response.url()) &&
      response.status() === 200,
  );

  await paragraph.fill(paragraphText);

  const response = await responsePromise;
  expect(response.status()).toBe(200);

  await page.reload();

  await expect(page.getByRole("textbox", { name: /block 1 content/i })).toHaveValue(paragraphText, {
    timeout: 10_000,
  });

  const reloadedBlockId = readParagraphBlockId(postId);
  expect(reloadedBlockId).toBeTruthy();
  expect(reloadedBlockId).toBe(initialBlockId);
});
