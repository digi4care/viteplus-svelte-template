import { expect, test, type APIRequestContext } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openBlockEditor, waitForEditorHydrated } from "./editor-helpers";

// Inline Inspector (no drawer) at 1440px so canvas controls stay unobstructed.
test.use({ viewport: { width: 1440, height: 1000 } });

function readDocument(postId: number):
  | {
      version?: number;
      document?: {
        version?: number;
        blocks?: Array<{ id?: unknown; type?: unknown; segments?: Array<{ text?: unknown }> }>;
      };
    }
  | undefined {
  const dataDir = process.env.BLOG_DATA_DIR!;
  const dbPath = path.join(dataDir, "blog.db");
  const database = new DatabaseSync(dbPath);
  const row = database
    .prepare("SELECT document_json, version FROM post_documents WHERE post_id = ?")
    .get(postId) as { document_json: string; version: number } | undefined;
  database.close();
  if (!row) return undefined;
  const parsed = JSON.parse(row.document_json) as {
    version?: number;
    blocks?: Array<{ id?: unknown; type?: unknown; segments?: Array<{ text?: unknown }> }>;
  };
  return { version: row.version, document: parsed };
}

async function createDraft(request: APIRequestContext, title: string): Promise<number> {
  const response = await request.post("/posts/new", { form: { title } });
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { type?: string; location?: string };
  const location = body.location ?? "";
  const match = location.match(/\/posts\/([1-9][0-9]*)/);
  const postId = Number(match?.[1]);
  expect(postId).toBeGreaterThan(0);
  return postId;
}

test("AI proposal generate/accept applies only selected text", async ({ page, request }) => {
  const title = `AI proposal ${Date.now()}`;
  const postId = await createDraft(request, title);

  const paraId = "para-stable";
  const headingId = "heading-stable";
  const beforePara = "Original paragraph";
  const proposedPara = "Proposed paragraph";
  const headingText = "Heading text";

  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 5,
      document: {
        version: 5,
        blocks: [
          { type: "paragraph", id: paraId, segments: [{ text: beforePara }] },
          { type: "heading", id: headingId, level: 1, segments: [{ text: headingText }] },
        ],
      },
    },
  });
  expect(saveResponse.status()).toBe(200);
  const saved = (await saveResponse.json()) as { version: number };
  const basedOnVersion = saved.version;

  const beforeDoc = readDocument(postId);
  expect(beforeDoc?.version).toBe(basedOnVersion);

  let capturedBody: any;
  await page.route(`**/posts/${postId}/proposal`, async (route) => {
    capturedBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        version: basedOnVersion,
        selectedBlockIds: [paraId],
        changes: [
          { blockId: paraId, type: "paragraph", beforeText: beforePara, afterText: proposedPara },
        ],
      }),
    });
  });

  await page.goto(`/posts/${postId}`);
  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({ timeout: 10_000 });
  // Wait for hydration before clicking: SSR renders the toolbar first.
  await waitForEditorHydrated(page);
  // Rewrite controls live in the Inspector Block tab.
  await page.getByRole("tab", { name: "Block" }).click();

  const rewriteButton = page.getByRole("button", { name: /Rewrite selected blocks/i });
  await expect(rewriteButton).toBeDisabled();

  const checkbox = page.getByRole("checkbox", { name: /Select block 1 for AI rewrite/i });
  await checkbox.check();
  await expect(page.getByText(/Selected:?\s*1/i)).toBeVisible();

  await page.getByRole("textbox", { name: /instruction/i }).fill("Make it concise");
  await rewriteButton.click();

  await expect(page.getByText("Proposal — not applied")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(proposedPara)).toBeVisible();

  expect(Object.keys(capturedBody).sort()).toEqual(["instruction", "selectedBlockIds", "version"]);
  expect(capturedBody.version).toBe(basedOnVersion);
  expect(capturedBody.selectedBlockIds).toEqual([paraId]);
  expect(capturedBody.instruction).toBe("Make it concise");
  expect(JSON.stringify(capturedBody)).not.toContain(beforePara);
  expect(JSON.stringify(capturedBody)).not.toContain(headingText);

  const unchangedDoc = readDocument(postId);
  expect(unchangedDoc?.version).toBe(beforeDoc?.version);
  expect(unchangedDoc?.document).toEqual(beforeDoc?.document);

  await expect(rewriteButton).toBeDisabled();

  await page.getByRole("button", { name: /Accept/i }).click();

  await page.reload();
  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({ timeout: 10_000 });
  await expect(await openBlockEditor(page, 1)).toHaveValue(proposedPara, {
    timeout: 10_000,
  });
  await expect(await openBlockEditor(page, 2)).toHaveValue(headingText);

  const afterDoc = readDocument(postId);
  expect(afterDoc?.version).toBe(basedOnVersion + 1);
  const blocks = afterDoc?.document?.blocks ?? [];
  expect(blocks.map((b) => b.id)).toEqual([paraId, headingId]);
  expect(blocks.map((b) => b.type)).toEqual(["paragraph", "heading"]);
  expect(blocks[0]?.segments?.[0]?.text).toBe(proposedPara);
  expect(blocks[1]?.segments?.[0]?.text).toBe(headingText);
});

test("AI proposal reject leaves document unchanged", async ({ page, request }) => {
  const title = `AI proposal reject ${Date.now()}`;
  const postId = await createDraft(request, title);

  const paraId = "para-stable";
  const headingId = "heading-stable";
  const beforePara = "Original paragraph";
  const proposedPara = "Proposed paragraph";
  const headingText = "Heading text";

  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 5,
      document: {
        version: 5,
        blocks: [
          { type: "paragraph", id: paraId, segments: [{ text: beforePara }] },
          { type: "heading", id: headingId, level: 1, segments: [{ text: headingText }] },
        ],
      },
    },
  });
  expect(saveResponse.status()).toBe(200);
  const saved = (await saveResponse.json()) as { version: number };
  const basedOnVersion = saved.version;

  const beforeDoc = readDocument(postId);

  await page.route(`**/posts/${postId}/proposal`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        version: basedOnVersion,
        selectedBlockIds: [paraId],
        changes: [
          { blockId: paraId, type: "paragraph", beforeText: beforePara, afterText: proposedPara },
        ],
      }),
    });
  });

  await page.goto(`/posts/${postId}`);
  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({ timeout: 10_000 });

  await page.getByRole("checkbox", { name: /Select block 1 for AI rewrite/i }).check();
  await page.getByRole("textbox", { name: /instruction/i }).fill("Make it concise");
  await page.getByRole("button", { name: /Rewrite selected blocks/i }).click();

  await expect(page.getByText("Proposal — not applied")).toBeVisible({ timeout: 10_000 });

  await page.getByRole("button", { name: /Reject/i }).click();
  await expect(page.getByText("Proposal — not applied")).not.toBeVisible();

  const afterDoc = readDocument(postId);
  expect(afterDoc?.version).toBe(beforeDoc?.version);
  expect(afterDoc?.document).toEqual(beforeDoc?.document);
});
