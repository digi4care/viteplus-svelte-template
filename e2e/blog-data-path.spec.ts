import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const configuredDataDir = process.env.BLOG_DATA_DIR!;
const fallbackDataDir = path.join(process.env.XDG_DATA_HOME!, "ai-content-writer-svelte");

test("draft is persisted in configured BLOG_DATA_DIR, not the fallback path", async ({ page }) => {
  await page.goto("/posts");
  await page.getByRole("link", { name: "New article" }).click();

  await expect(page).toHaveURL(/\/posts\/new\/?$/);

  const title = `Data path draft ${Date.now()}`;
  await page.getByRole("textbox", { name: /title/i }).fill(title);
  await page.getByRole("button", { name: /create|save|submit|draft/i }).click({ force: true });

  await expect(page).toHaveURL(/\/posts\/[1-9][0-9]*\/?$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  const configuredDbPath = path.join(configuredDataDir, "blog.db");
  expect(fs.existsSync(configuredDbPath)).toBe(true);

  const database = new DatabaseSync(configuredDbPath);
  const row = database.prepare("SELECT title FROM posts WHERE title = ?").get(title) as
    | { title: string }
    | undefined;
  database.close();
  expect(row?.title).toBe(title);

  const fallbackDbPath = path.join(fallbackDataDir, "blog.db");
  expect(fs.existsSync(fallbackDbPath)).toBe(false);
});
