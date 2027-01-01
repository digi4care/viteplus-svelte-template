import { expect, test, type APIRequestContext } from "@playwright/test";
import { openBlockEditor, waitForEditorHydrated } from "./editor-helpers";

async function createDraft(request: APIRequestContext, title: string): Promise<number> {
  const response = await request.post("/posts/new", { form: { title } });
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { location?: string };
  const postId = Number(body.location?.match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);
  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 5,
      document: {
        version: 5,
        blocks: [{ type: "paragraph", id: "target", segments: [{ text: "Original text" }] }],
      },
    },
  });
  expect(saveResponse.status()).toBe(200);
  return postId;
}

test("undo and redo restore block text edits", async ({ page, request }) => {
  const postId = await createDraft(request, `Undo text ${Date.now()}`);
  await page.goto(`/posts/${postId}`);
  await waitForEditorHydrated(page);

  const editor = await openBlockEditor(page, 1);
  await editor.click();
  await page.keyboard.type("!");
  await expect(editor).toHaveValue("Original text!", { timeout: 5_000 });

  const undoButton = page.getByRole("button", { name: "Undo" });
  await expect(undoButton).toBeEnabled();
  await undoButton.click();
  await expect(await openBlockEditor(page, 1)).toHaveValue("Original text");

  const redoButton = page.getByRole("button", { name: "Redo" });
  await expect(redoButton).toBeEnabled();
  await redoButton.click();
  await expect(await openBlockEditor(page, 1)).toHaveValue("Original text!");
});

test("undo removes an inserted paragraph and redo restores it", async ({ page, request }) => {
  const postId = await createDraft(request, `Undo insert ${Date.now()}`);
  await page.goto(`/posts/${postId}`);
  await waitForEditorHydrated(page);
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();

  await page.getByRole("button", { name: "Insert paragraph" }).click();
  await expect(await openBlockEditor(page, 2)).toBeVisible({ timeout: 5_000 });

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /^Edit block 2 content$/i })).toHaveCount(0);

  await page.getByRole("button", { name: "Redo" }).click();
  await expect(await openBlockEditor(page, 2)).toBeVisible({ timeout: 5_000 });
});
