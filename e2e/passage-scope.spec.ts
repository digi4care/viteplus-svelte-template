import { expect, test, type APIRequestContext } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openBlockEditor } from "./editor-helpers";

function readDocument(
  postId: number,
): { version?: number; document?: { blocks?: unknown[] } } | undefined {
  const dataDir = process.env.BLOG_DATA_DIR!;
  const database = new DatabaseSync(path.join(dataDir, "blog.db"));
  const row = database
    .prepare("SELECT document_json, version FROM post_documents WHERE post_id = ?")
    .get(postId) as { document_json: string; version: number } | undefined;
  database.close();
  if (!row) return undefined;
  return {
    version: row.version,
    document: JSON.parse(row.document_json) as { blocks?: unknown[] },
  };
}

async function seedParagraph(
  request: APIRequestContext,
  title: string,
): Promise<{ postId: number; version: number }> {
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
        blocks: [
          { type: "paragraph", id: "target", segments: [{ text: "Original passage text" }] },
        ],
      },
    },
  });
  expect(saveResponse.status()).toBe(200);
  const saved = (await saveResponse.json()) as { version: number };
  return { postId, version: saved.version };
}

async function selectPassage(page: import("@playwright/test").Page) {
  const editor = await openBlockEditor(page, 1);
  await editor.evaluate((element) => {
    const textarea = element as HTMLTextAreaElement;
    textarea.focus();
    textarea.setSelectionRange(0, 8);
    textarea.dispatchEvent(new Event("select"));
  });
  await expect(page.getByText("Passage scope:")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("toolbar", { name: "Selection actions" })).toBeVisible({
    timeout: 10_000,
  });
}

test("passage proposal accept applies only the selected range", async ({ page, request }) => {
  const { postId, version } = await seedParagraph(request, `Passage accept ${Date.now()}`);

  await page.route(`**/posts/${postId}/proposal`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        postId,
        basedOnVersion: version,
        selectedBlockIds: ["target"],
        scope: [{ blockId: "target", start: 0, end: 8 }],
        changes: [
          {
            blockId: "target",
            type: "paragraph",
            beforeText: "Original",
            afterText: "Revised",
          },
        ],
      }),
    });
  });

  await page.goto(`/posts/${postId}`);
  await selectPassage(page);
  await page.getByRole("button", { name: "Ask AI" }).first().click();
  await page.getByRole("dialog", { name: "AI assistant" }).getByRole("textbox").fill("Tighten");
  await page.getByRole("button", { name: "Generate proposal" }).click();
  await expect(page.getByText("Before: Original")).toBeVisible({ timeout: 10_000 });
  const acceptResponse = page.waitForResponse(
    (response) => response.url().includes("/proposal/accept") && response.status() === 200,
  );
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await acceptResponse;

  const persisted = readDocument(postId);
  expect(persisted?.document?.blocks).toEqual([
    {
      type: "paragraph",
      id: "target",
      segments: [{ text: "Revised" }, { text: " passage text" }],
    },
  ]);
});

test("passage proposal reject leaves the document unchanged", async ({ page, request }) => {
  const { postId, version } = await seedParagraph(request, `Passage reject ${Date.now()}`);
  const before = readDocument(postId);

  await page.route(`**/posts/${postId}/proposal`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        postId,
        basedOnVersion: version,
        selectedBlockIds: ["target"],
        scope: [{ blockId: "target", start: 0, end: 8 }],
        changes: [
          {
            blockId: "target",
            type: "paragraph",
            beforeText: "Original",
            afterText: "Revised",
          },
        ],
      }),
    });
  });

  await page.goto(`/posts/${postId}`);
  await selectPassage(page);
  await page.getByRole("button", { name: "Ask AI" }).first().click();
  await page.getByRole("dialog", { name: "AI assistant" }).getByRole("textbox").fill("Tighten");
  await page.getByRole("button", { name: "Generate proposal" }).click();
  await expect(page.getByText("Before: Original")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Reject", exact: true }).click();
  await expect(page.getByText("Before: Original")).not.toBeVisible();

  const after = readDocument(postId);
  expect(after?.version).toBe(before?.version);
  expect(after?.document).toEqual(before?.document);
});
