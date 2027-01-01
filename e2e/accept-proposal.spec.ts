import { expect, test, type APIRequestContext } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openBlockEditor } from "./editor-helpers";
import { seedFakePeerRoute } from "./fake-acp-peer";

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

async function seedTwoBlockDraft(request: APIRequestContext, title: string) {
  const postId = await createDraft(request, title);
  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 5,
      document: {
        version: 5,
        blocks: [
          { type: "paragraph", id: "para-stable", segments: [{ text: "Original paragraph" }] },
          { type: "heading", id: "heading-stable", level: 1, segments: [{ text: "Heading text" }] },
        ],
      },
    },
  });
  expect(saveResponse.status()).toBe(200);
  const saved = (await saveResponse.json()) as { version: number };
  return { postId, version: saved.version };
}

test("accept proposal updates only selected block text", async ({ page, request }) => {
  await seedFakePeerRoute(request);
  const { postId, version: basedOnVersion } = await seedTwoBlockDraft(
    request,
    `Accept proposal ${Date.now()}`,
  );

  const proposalResponse = await request.post(`/posts/${postId}/proposal`, {
    data: {
      version: basedOnVersion,
      instruction: "Rewrite",
      selectedBlockIds: ["para-stable"],
    },
  });
  expect(proposalResponse.status()).toBe(200);
  const proposal = (await proposalResponse.json()) as {
    proposalId: string;
    changes: Array<{ afterText: string }>;
  };
  expect(proposal.changes[0]?.afterText).toBe("Original paragraph (rewritten)");

  const acceptResponse = await request.post(`/posts/${postId}/proposal/accept`, {
    data: { proposalId: proposal.proposalId },
  });
  expect(acceptResponse.status()).toBe(200);
  const accepted = (await acceptResponse.json()) as {
    version: number;
    document: {
      blocks: Array<{ id: string; type: string; segments?: Array<{ text?: string }> }>;
    };
    appliedBlockIds: string[];
  };

  expect(accepted.version).toBe(basedOnVersion + 1);
  expect(accepted.appliedBlockIds).toEqual(["para-stable"]);
  expect(accepted.document.blocks.map((block) => block.id)).toEqual([
    "para-stable",
    "heading-stable",
  ]);
  expect(accepted.document.blocks.map((block) => block.type)).toEqual(["paragraph", "heading"]);
  expect(accepted.document.blocks[0].segments?.[0]?.text).toBe("Original paragraph (rewritten)");
  expect(accepted.document.blocks[1].segments?.[0]?.text).toBe("Heading text");

  const afterDoc = readDocument(postId);
  expect(afterDoc?.version).toBe(basedOnVersion + 1);
  expect(afterDoc?.document?.blocks?.[0]?.segments?.[0]?.text).toBe(
    "Original paragraph (rewritten)",
  );
  expect(afterDoc?.document?.blocks?.[1]?.segments?.[0]?.text).toBe("Heading text");

  // A proposal id is single-use: reusing it must not apply the change again.
  const reuseResponse = await request.post(`/posts/${postId}/proposal/accept`, {
    data: { proposalId: proposal.proposalId },
  });
  expect(reuseResponse.status()).toBe(404);

  await page.goto(`/posts/${postId}`);
  await expect(await openBlockEditor(page, 1)).toHaveValue("Original paragraph (rewritten)", {
    timeout: 10_000,
  });
});

test("stale proposal returns 409 and preserves newer document", async ({ request }) => {
  await seedFakePeerRoute(request);
  const { postId, version: basedOnVersion } = await seedTwoBlockDraft(
    request,
    `Stale proposal ${Date.now()}`,
  );

  const proposalResponse = await request.post(`/posts/${postId}/proposal`, {
    data: {
      version: basedOnVersion,
      instruction: "Rewrite",
      selectedBlockIds: ["para-stable"],
    },
  });
  expect(proposalResponse.status()).toBe(200);
  const proposal = (await proposalResponse.json()) as { proposalId: string };

  const editResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: basedOnVersion,
      document: {
        version: 5,
        blocks: [
          { type: "paragraph", id: "para-stable", segments: [{ text: "Newer paragraph" }] },
          { type: "heading", id: "heading-stable", level: 1, segments: [{ text: "Heading text" }] },
        ],
      },
    },
  });
  expect(editResponse.status()).toBe(200);

  const acceptResponse = await request.post(`/posts/${postId}/proposal/accept`, {
    data: { proposalId: proposal.proposalId },
  });
  expect(acceptResponse.status()).toBe(409);

  const afterDoc = readDocument(postId);
  expect(afterDoc?.document?.blocks?.[0]?.segments?.[0]?.text).toBe("Newer paragraph");
});
