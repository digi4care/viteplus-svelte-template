import { expect, test, type APIRequestContext } from "@playwright/test";
import { openBlockEditor } from "./editor-helpers";

async function createDraft(request: APIRequestContext, title: string): Promise<number> {
  const response = await request.post("/posts/new", { form: { title } });
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { location?: string };
  const postId = Number(body.location?.match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);
  return postId;
}

test("blocks render as article text with inline marks and mark edits round-trip", async ({
  page,
  request,
}) => {
  const postId = await createDraft(request, `Paper canvas ${Date.now()}`);
  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 5,
      document: {
        version: 5,
        blocks: [
          {
            type: "paragraph",
            id: "paper-para",
            segments: [{ text: "Plain text" }],
          },
          {
            type: "heading",
            id: "paper-heading",
            level: 2,
            segments: [
              { text: "Bold heading", bold: true },
              { text: " and italic", italic: true },
            ],
          },
        ],
      },
    },
  });
  expect(saveResponse.status()).toBe(200);

  await page.goto(`/posts/${postId}`);

  // Rendered without opening an editor: bold and italic are real markup.
  await expect(page.locator("strong", { hasText: "Bold heading" })).toBeVisible({
    timeout: 10_000,
  });
  await expect(
    page.getByRole("heading", { name: "Bold heading and italic", level: 2 }),
  ).toBeVisible();

  // Edit the paragraph and bold the whole line via the mark toolbar.
  const editor = await openBlockEditor(page, 1);
  await editor.click();
  await editor.press("ControlOrMeta+a");
  await page
    .getByRole("toolbar", { name: /^Inline formatting for block/ })
    .getByRole("button", { name: "Bold" })
    .click();
  await expect(editor).toHaveValue("**Plain text**");

  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.locator("strong", { hasText: "Plain text" })).toBeVisible({
    timeout: 10_000,
  });
  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({
    timeout: 10_000,
  });

  await page.reload();
  await expect(page.locator("strong", { hasText: "Plain text" })).toBeVisible({
    timeout: 10_000,
  });
});
