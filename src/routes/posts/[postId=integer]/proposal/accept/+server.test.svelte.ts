import { expect, test } from "vite-plus/test";
import { assert } from "assertcheck";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  createDraft,
  getPostDocument,
  getPostNote,
  savePostDocument,
  savePostNote,
} from "#lib/server/db";
import { POST } from "./+server";

function createPostWithText(): { postId: number; version: number } {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "proposal-accept-"));
  assert.notEmpty(dataDir, "proposal test database directory must be configured");
  process.env.BLOG_DATA_DIR = dataDir;
  const postId = createDraft("Proposal acceptance test");
  const current = getPostDocument(postId);
  if (!current) throw new Error("Proposal test document was not created");
  const saved = savePostDocument(postId, current.version, {
    version: 5,
    blocks: [{ type: "paragraph", id: "target", segments: [{ text: "Current text" }] }],
  });
  if (!saved) throw new Error("Proposal test document could not be saved");
  return { postId, version: saved.version };
}

function accept(postId: number, version: number): Promise<Response> {
  return POST({
    params: { postId: String(postId) },
    request: new Request("http://localhost/proposal/accept", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        proposal: {
          postId,
          basedOnVersion: version,
          selectedBlockIds: ["target"],
          changes: [
            {
              blockId: "target",
              type: "paragraph",
              beforeText: "Current text",
              afterText: "Accepted proposal text",
            },
          ],
        },
      }),
    }),
  } as Parameters<typeof POST>[0]);
}

test("accept applies only the reviewed block and persists the new text", async () => {
  const { postId, version } = createPostWithText();
  const response = await accept(postId, version);
  expect(response.status).toBe(200);
  const persisted = getPostDocument(postId);
  assert.notNil(persisted, "accepted proposal document must remain available");
  expect(persisted.document.blocks).toEqual([
    { type: "paragraph", id: "target", segments: [{ text: "Accepted proposal text" }] },
  ]);
});

test("accept rejects a changed document instead of applying stale proposal text", async () => {
  const { postId, version } = createPostWithText();
  const current = getPostDocument(postId);
  if (!current) throw new Error("Proposal test document disappeared");
  const changed = savePostDocument(postId, current.version, {
    version: 5,
    blocks: [{ type: "paragraph", id: "target", segments: [{ text: "Edited since proposal" }] }],
  });
  if (!changed) throw new Error("Proposal test document could not be edited");

  await expect(accept(postId, version)).rejects.toMatchObject({ status: 409 });
  const persisted = getPostDocument(postId);
  assert.notNil(persisted, "stale proposal document must remain available");
  expect(persisted.document.blocks).toEqual([
    { type: "paragraph", id: "target", segments: [{ text: "Edited since proposal" }] },
  ]);
});

test("accept parses proposed markdown and preserves unchanged marks in a passage", async () => {
  const { postId, version } = createPostWithText();
  const current = getPostDocument(postId);
  if (!current) throw new Error("Proposal test document was not created");
  const seeded = savePostDocument(postId, current.version, {
    version: 5,
    blocks: [
      {
        type: "paragraph",
        id: "target",
        segments: [{ text: "Keep " }, { text: "bold", bold: true }, { text: " end" }],
      },
    ],
  });
  if (!seeded) throw new Error("Proposal test document could not be seeded");

  const response = await POST({
    params: { postId: String(postId) },
    request: new Request("http://localhost/proposal/accept", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        proposal: {
          postId,
          basedOnVersion: seeded.version,
          selectedBlockIds: ["target"],
          scope: [{ blockId: "target", start: 0, end: 4 }],
          changes: [
            {
              blockId: "target",
              type: "paragraph",
              beforeText: "Keep",
              afterText: "**New**",
            },
          ],
        },
      }),
    }),
  } as Parameters<typeof POST>[0]);
  expect(response.status).toBe(200);
  const persisted = getPostDocument(postId);
  assert.notNil(persisted, "accepted passage document must remain available");
  expect(persisted.document.blocks).toEqual([
    {
      type: "paragraph",
      id: "target",
      segments: [
        { text: "New", bold: true },
        { text: " " },
        { text: "bold", bold: true },
        { text: " end" },
      ],
    },
  ]);
});

test("accept leaves existing notes unchanged", async () => {
  const { postId, version } = createPostWithText();
  const note = savePostNote(postId, "target", "Review this block");
  const response = await accept(postId, version);
  expect(response.status).toBe(200);
  expect(getPostNote(postId, "target")).toEqual(note);
});

test("accept rejects a passage proposal whose range no longer matches", async () => {
  const { postId, version } = createPostWithText();
  await expect(
    POST({
      params: { postId: String(postId) },
      request: new Request("http://localhost/proposal/accept", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          proposal: {
            postId,
            basedOnVersion: version,
            selectedBlockIds: ["target"],
            scope: [{ blockId: "target", start: 0, end: 7 }],
            changes: [
              {
                blockId: "target",
                type: "paragraph",
                beforeText: "Stale text",
                afterText: "Revised",
              },
            ],
          },
        }),
      }),
    } as Parameters<typeof POST>[0]),
  ).rejects.toMatchObject({ status: 409 });
});
