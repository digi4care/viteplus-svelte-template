import { expect, test, type APIRequestContext, type Locator } from "@playwright/test";
import { openBlockEditor, waitForEditorHydrated } from "./editor-helpers";

// Mobile layout review: verifies source order and accessible names, not CSS
// classes or colors — visual styling remains for browser review.
test.use({ viewport: { width: 390, height: 844 } });

async function seedDraft(
  request: APIRequestContext,
  title: string,
  blockText: string,
): Promise<{ postId: number; blockId: string }> {
  const response = await request.post("/posts/new", { form: { title } });
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { location?: string };
  const postId = Number(body.location?.match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);

  // A fresh draft's document row starts at version 4 with one empty paragraph block.
  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 5,
      document: {
        version: 5,
        blocks: [{ type: "paragraph", id: "seed-block-1", segments: [{ text: blockText }] }],
      },
    },
    headers: { "content-type": "application/json" },
  });
  expect(saveResponse.status()).toBe(200);
  const saved = (await saveResponse.json()) as { document: { blocks: Array<{ id: string }> } };
  const blockId = saved.document.blocks[0]?.id;
  expect(blockId).toBeTruthy();
  return { postId, blockId: blockId ?? "" };
}

// An element is visually rendered only when it has real painted dimensions;
// clipped 1px screen-reader text and hidden labels do not count.
async function isVisuallyRendered(locator: Locator): Promise<boolean> {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      return false;
    }
    const rect = element.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1;
  });
}

// The AI rewrite controls live in the Inspector's Block tab, a drawer at
// narrow widths; open it before interacting with them.
async function openProposalPanel(page: import("@playwright/test").Page) {
  // Wait for hydration before clicking: SSR renders the toolbar first.
  await waitForEditorHydrated(page);
  await page.getByRole("button", { name: "Inspector", exact: true }).click();
  await page.getByRole("tab", { name: "Block" }).click();
}

test("at 390px document blocks render before the AI rewrite controls", async ({
  page,
  request,
}) => {
  const { postId } = await seedDraft(
    request,
    `Mobile order ${Date.now()}`,
    `Mobile body ${Date.now()}`,
  );

  await page.goto(`/posts/${postId}`);

  const blockEditor = page.getByRole("button", { name: /^Edit block 1 content$/i });
  await openProposalPanel(page);
  const rewriteControls = page.getByRole("button", { name: /rewrite/i });

  await expect(blockEditor).toBeVisible({ timeout: 10_000 });
  await expect(rewriteControls).toBeVisible({ timeout: 10_000 });

  const blocksFirst = await blockEditor.evaluate(
    (node, other) =>
      other !== null &&
      (node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    await rewriteControls.elementHandle(),
  );
  expect(blocksFirst).toBe(true);
});

test("block controls keep accessible names while Block N labels are not visually rendered", async ({
  page,
  request,
}) => {
  const { postId } = await seedDraft(
    request,
    `Mobile labels ${Date.now()}`,
    `Mobile paragraph ${Date.now()}`,
  );

  await page.goto(`/posts/${postId}`);

  const content = await openBlockEditor(page, 1);
  const typeSelect = page.getByRole("combobox", { name: /block 1 type/i });

  await expect(content).toBeVisible({ timeout: 10_000 });
  await expect(typeSelect).toBeVisible({ timeout: 10_000 });

  for (const pattern of [/^Block 1 content$/, /^Block 1 type$/]) {
    const candidates = await page.getByText(pattern).all();
    for (const candidate of candidates) {
      expect(await isVisuallyRendered(candidate)).toBe(false);
    }
  }
});

test("block textareas start from a 2-3 row minimum", async ({ page, request }) => {
  const { postId } = await seedDraft(
    request,
    `Mobile rows ${Date.now()}`,
    `Mobile rows ${Date.now()}`,
  );

  await page.goto(`/posts/${postId}`);

  const content = await openBlockEditor(page, 1);
  await expect(content).toBeVisible({ timeout: 10_000 });
  await expect(content).toHaveAttribute("rows", /^[23]$/);
});

test("proposal review keeps Accept and Reject at the top, reachable at 390px", async ({
  page,
  request,
}) => {
  const beforeText = `Proposal before ${Date.now()}`;
  const afterText = `Proposal after ${Date.now()}`;
  const { postId, blockId } = await seedDraft(request, `Proposal mobile ${Date.now()}`, beforeText);

  // Proposal generation needs an external AI writer process, so the server's
  // contract is mocked with a faithful response: same shape the client
  // validates (postId, basedOnVersion, instruction, selectedBlockIds, changes
  // with blockId/type/beforeText/afterText). Only review-card layout is
  // asserted; accept/reject behavior itself is covered by API-level specs.
  await page.route(`**/posts/${postId}/proposal`, async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    const payload = route.request().postDataJSON() as {
      version?: number;
      instruction?: string;
      selectedBlockIds?: string[];
    };
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        postId,
        basedOnVersion: payload.version,
        instruction: payload.instruction,
        selectedBlockIds: payload.selectedBlockIds,
        changes: [{ blockId, type: "paragraph", beforeText, afterText }],
      }),
    });
  });

  await page.goto(`/posts/${postId}`);

  await openProposalPanel(page);
  await page.getByRole("button", { name: /select all/i }).click();
  await page.getByRole("textbox", { name: /^instruction$/i }).fill("Tighten the wording");
  await page.getByRole("button", { name: /rewrite/i }).click();

  const accept = page.getByRole("button", { name: "Accept", exact: true });
  const reject = page.getByRole("button", { name: "Reject", exact: true });
  await expect(accept).toBeVisible({ timeout: 10_000 });
  await expect(reject).toBeVisible();

  const before = page
    .getByRole("region", { name: "AI proposal" })
    .getByText(beforeText, { exact: true });
  await expect(before).toBeVisible();
  const beforeHandle = await before.elementHandle();

  const acceptComesFirst = await accept.evaluate(
    (node, other) =>
      other !== null &&
      (node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    beforeHandle,
  );
  expect(acceptComesFirst).toBe(true);

  const rejectComesFirst = await reject.evaluate(
    (node, other) =>
      other !== null &&
      (node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    beforeHandle,
  );
  expect(rejectComesFirst).toBe(true);
});
