import { expect, test } from "vite-plus/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDraft, getPostDocument, savePostDocument } from "#lib/server/db";
import { DELETE, GET, PUT } from "./+server";

function routeArgs(postId: number, blockId: string, request?: Request) {
  return {
    params: { postId, blockId },
    request: request ?? new Request("http://localhost/notes"),
  } as Parameters<typeof GET>[0];
}

test("per-block note API creates, reads, updates, and deletes the article note", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "draftroom-note-api-"));
  process.env.BLOG_DATA_DIR = dataDir;
  const postId = createDraft("Note API");
  const current = getPostDocument(postId);
  expect(current).not.toBeNull();
  if (!current) throw new Error("Note API document was not created");
  const savedDocument = savePostDocument(postId, current.version, {
    version: 5,
    blocks: [{ type: "paragraph", id: "note-target", segments: [{ text: "Anchor quote" }] }],
  });
  expect(savedDocument).not.toBeNull();

  const absent = await GET(routeArgs(postId, "note-target"));
  expect(absent.status).toBe(200);
  await expect(absent.json()).resolves.toEqual({ note: null });

  const created = await PUT(
    routeArgs(
      postId,
      "note-target",
      new Request("http://localhost/notes", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "Remember this detail" }),
      }),
    ),
  );
  expect(created.status).toBe(200);
  const createdBody = (await created.json()) as {
    note: { id: string; blockId: string; text: string };
  };
  expect(createdBody.note).toMatchObject({ blockId: "note-target", text: "Remember this detail" });

  const read = await GET(routeArgs(postId, "note-target"));
  expect(await read.json()).toMatchObject({
    note: { id: createdBody.note.id, text: "Remember this detail" },
  });

  const updated = await PUT(
    routeArgs(
      postId,
      "note-target",
      new Request("http://localhost/notes", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "Updated note" }),
      }),
    ),
  );
  expect(await updated.json()).toMatchObject({
    note: { id: createdBody.note.id, text: "Updated note" },
  });

  const removed = await DELETE(routeArgs(postId, "note-target"));
  expect(removed.status).toBe(200);
  const afterDelete = GET(routeArgs(postId, "note-target"));
  expect(await afterDelete.json()).toEqual({ note: null });

  await expect(
    PUT(
      routeArgs(
        postId,
        "note-target",
        new Request("http://localhost/notes", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: "  " }),
        }),
      ),
    ),
  ).rejects.toMatchObject({ status: 400 });
  rmSync(dataDir, { recursive: true, force: true });
});
