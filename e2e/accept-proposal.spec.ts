import { expect, test } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openBlockEditor } from "./editor-helpers";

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

async function createDraft(request: any, title: string): Promise<number> {
  const response = await request.post("/posts/new", { form: { title } });
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { type?: string; location?: string };
  const location = body.location ?? "";
  const match = location.match(/\/posts\/([1-9][0-9]*)/);
  const postId = Number(match?.[1]);
  expect(postId).toBeGreaterThan(0);
  return postId;
}

test("accept proposal updates only selected block text", async ({ page, request }) => {
  const title = `Accept proposal ${Date.now()}`;
  const postId = await createDraft(request, title);

  const paraId = "para-stable";
  const headingId = "heading-stable";
  const beforePara = "Original paragraph";
  const afterPara = "Proposed paragraph";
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
  const saved = (await saveResponse.json()) as { version: number; document: any };
  const basedOnVersion = saved.version;

  const beforeDoc = readDocument(postId);
  expect(beforeDoc?.version).toBe(basedOnVersion);

  const proposalResponse = await request.post(`/posts/${postId}/proposal/accept`, {
    data: {
      proposal: {
        postId,
        basedOnVersion,
        selectedBlockIds: [paraId],
        changes: [
          { blockId: paraId, type: "paragraph", beforeText: beforePara, afterText: afterPara },
        ],
      },
    },
  });
  expect(proposalResponse.status()).toBe(200);
  const accepted = (await proposalResponse.json()) as {
    version: number;
    document: {
      blocks: Array<{ id: string; type: string; segments?: Array<{ text?: string }> }>;
    };
    appliedBlockIds: string[];
  };

  expect(accepted.version).toBe(basedOnVersion + 1);
  expect(accepted.appliedBlockIds).toEqual([paraId]);
  expect(accepted.document.blocks.map((block) => block.id)).toEqual([paraId, headingId]);
  expect(accepted.document.blocks.map((block) => block.type)).toEqual(["paragraph", "heading"]);
  expect(accepted.document.blocks[0].segments?.[0]?.text).toBe(afterPara);
  expect(accepted.document.blocks[1].segments?.[0]?.text).toBe(headingText);

  const afterDoc = readDocument(postId);
  expect(afterDoc?.version).toBe(basedOnVersion + 1);
  expect(afterDoc?.document?.blocks?.[0]?.segments?.[0]?.text).toBe(afterPara);
  expect(afterDoc?.document?.blocks?.[1]?.segments?.[0]?.text).toBe(headingText);

  await page.goto(`/posts/${postId}`);
  await expect(await openBlockEditor(page, 1)).toHaveValue(afterPara, { timeout: 10_000 });
});

test("stale proposal returns 409 and preserves newer document", async ({ request }) => {
  const title = `Stale proposal ${Date.now()}`;
  const postId = await createDraft(request, title);

  const paraId = "para-stable";
  const headingId = "heading-stable";
  const beforePara = "Original paragraph";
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

  const newerPara = "Newer paragraph";
  const editResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: basedOnVersion,
      document: {
        version: 5,
        blocks: [
          { type: "paragraph", id: paraId, segments: [{ text: newerPara }] },
          { type: "heading", id: headingId, level: 1, segments: [{ text: headingText }] },
        ],
      },
    },
  });
  expect(editResponse.status()).toBe(200);
  const edited = (await editResponse.json()) as { version: number };
  const newerVersion = edited.version;

  const proposalResponse = await request.post(`/posts/${postId}/proposal/accept`, {
    data: {
      proposal: {
        postId,
        basedOnVersion,
        selectedBlockIds: [paraId],
        changes: [
          {
            blockId: paraId,
            type: "paragraph",
            beforeText: beforePara,
            afterText: "Proposed paragraph",
          },
        ],
      },
    },
  });
  expect(proposalResponse.status()).toBe(409);

  const afterDoc = readDocument(postId);
  expect(afterDoc?.version).toBe(newerVersion);
  expect(afterDoc?.document?.blocks?.[0]?.segments?.[0]?.text).toBe(newerPara);
});

test("proposal with unselected changed block returns 400 and does not write", async ({
  request,
}) => {
  const title = `Invalid scope proposal ${Date.now()}`;
  const postId = await createDraft(request, title);

  const paraId = "para-stable";
  const headingId = "heading-stable";
  const beforePara = "Original paragraph";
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

  const proposalResponse = await request.post(`/posts/${postId}/proposal/accept`, {
    data: {
      proposal: {
        postId,
        basedOnVersion,
        selectedBlockIds: [paraId],
        changes: [
          {
            blockId: paraId,
            type: "paragraph",
            beforeText: beforePara,
            afterText: "Proposed paragraph",
          },
          {
            blockId: headingId,
            type: "heading",
            beforeText: headingText,
            afterText: "Changed heading",
          },
        ],
      },
    },
  });
  expect(proposalResponse.status()).toBe(400);

  const afterDoc = readDocument(postId);
  expect(afterDoc?.version).toBe(beforeDoc?.version);
  expect(afterDoc?.document).toEqual(beforeDoc?.document);
});
