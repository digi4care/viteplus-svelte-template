import { expect, test } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openBlockEditor } from "./editor-helpers";

function readDocument(postId: number): { document?: { blocks?: unknown[] } } | undefined {
  const dataDir = process.env.BLOG_DATA_DIR!;
  const database = new DatabaseSync(path.join(dataDir, "blog.db"));
  const row = database
    .prepare("SELECT document_json FROM post_documents WHERE post_id = ?")
    .get(postId) as { document_json: string } | undefined;
  database.close();
  if (!row) return undefined;
  return { document: JSON.parse(row.document_json) as { blocks?: unknown[] } };
}

test("passage proposal on a list applies only to the selected item", async ({ page, request }) => {
  const response = await request.post("/posts/new", {
    form: { title: `List scope ${Date.now()}` },
  });
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { location?: string };
  const postId = Number(body.location?.match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);
  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 5,
      document: {
        version: 5,
        blocks: [
          {
            type: "list",
            id: "list-target",
            items: [[{ text: "First item" }], [{ text: "Second item" }]],
          },
        ],
      },
    },
  });
  expect(saveResponse.status()).toBe(200);
  const saved = (await saveResponse.json()) as { version: number };

  await page.route(`**/posts/${postId}/proposal`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        postId,
        basedOnVersion: saved.version,
        selectedBlockIds: ["list-target"],
        scope: [{ blockId: "list-target", start: 0, end: 5 }],
        changes: [
          {
            blockId: "list-target",
            type: "list",
            beforeText: "First",
            afterText: "Revised",
          },
        ],
      }),
    });
  });

  await page.goto(`/posts/${postId}`);
  const editor = await openBlockEditor(page, 1);
  await editor.evaluate((element) => {
    const textarea = element as HTMLTextAreaElement;
    textarea.focus();
    textarea.setSelectionRange(0, 5);
    textarea.dispatchEvent(new Event("select"));
  });
  await expect(page.getByText("Passage scope:")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Ask AI" }).first().click();
  await page.getByRole("dialog", { name: "AI assistant" }).getByRole("textbox").fill("Tighten");
  await page.getByRole("button", { name: "Generate proposal" }).click();
  await expect(page.getByText("Before: First")).toBeVisible({ timeout: 10_000 });
  const acceptResponse = page.waitForResponse(
    (response) => response.url().includes("/proposal/accept") && response.status() === 200,
  );
  await page
    .getByRole("dialog", { name: "AI assistant" })
    .getByRole("button", { name: "Accept", exact: true })
    .click();
  await acceptResponse;

  expect(readDocument(postId)?.document?.blocks).toEqual([
    {
      type: "list",
      id: "list-target",
      items: [[{ text: "Revised" }, { text: " item" }], [{ text: "Second item" }]],
    },
  ]);
});
