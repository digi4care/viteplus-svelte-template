import { expect, test } from "@playwright/test";
import { openBlockEditor } from "./editor-helpers";

test("delete block flow shows confirmation for non-empty blocks and deletes empty blocks immediately", async ({
  page,
}) => {
  await page.goto("/posts");
  await page.getByRole("link", { name: "New article" }).click();

  await expect(page).toHaveURL(/\/posts\/new\/?$/);

  const title = `Delete block ${Date.now()}`;
  await page.getByRole("textbox", { name: /title/i }).fill(title);
  await page.getByRole("button", { name: /create|save|submit|draft/i }).click({ force: true });

  await expect(page).toHaveURL(/\/posts\/[1-9][0-9]*\/?$/);

  const postId = Number(page.url().match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);

  const paragraphText = `Paragraph text ${Date.now()}`;
  const paragraph = await openBlockEditor(page, 1);
  await page.waitForLoadState("networkidle");

  const saveResponsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      /\/posts\/[1-9][0-9]*\/?$/.test(response.url()) &&
      response.status() === 200,
  );

  await paragraph.fill(paragraphText);

  const saveResponse = await saveResponsePromise;
  const saveBody = (await saveResponse.json()) as {
    version: number;
    document: {
      blocks: Array<{ id?: unknown; type?: unknown; segments?: Array<{ text?: unknown }> }>;
    };
  };
  expect(saveBody.document.blocks[0]?.segments?.[0]?.text).toBe(paragraphText);

  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({ timeout: 10_000 });

  const actionsButton = page.getByRole("button", { name: /block 1 actions/i });
  const deleteBlockControl = page
    .getByRole("button", { name: /delete block/i })
    .or(page.getByRole("menuitem", { name: /delete block/i }));

  await actionsButton.click();
  await deleteBlockControl.click();

  await expect(page.getByText("Delete block?")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Cancel" }).click();

  await expect(page.getByRole("textbox", { name: /block 1 content/i })).toHaveValue(paragraphText, {
    timeout: 10_000,
  });

  await actionsButton.click();
  await deleteBlockControl.click();

  await expect(page.getByText("Delete block?")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Delete" }).click();

  await expect(page.getByRole("textbox", { name: /block 1 content/i })).toHaveCount(0, {
    timeout: 10_000,
  });

  await page.reload();

  await expect(page.getByRole("textbox", { name: /block 1 content/i })).toHaveCount(0, {
    timeout: 10_000,
  });

  await page.getByRole("button", { name: /add block/i }).click();

  const emptyParagraph = page.getByRole("textbox", { name: /block 1 content/i });
  await expect(emptyParagraph).toBeVisible({ timeout: 10_000 });
  await expect(emptyParagraph).toHaveValue("");

  await actionsButton.click();
  await deleteBlockControl.click();

  await expect(page.getByText("Delete block?")).not.toBeVisible();
  await expect(page.getByRole("textbox", { name: /block 1 content/i })).toHaveCount(0, {
    timeout: 10_000,
  });
});
