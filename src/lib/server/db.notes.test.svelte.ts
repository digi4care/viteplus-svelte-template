import { expect, test } from "vite-plus/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createDraft,
  deletePostNote,
  getPostNote,
  getPostDocument,
  savePostDocument,
  savePostNote,
} from "#lib/server/db";

test("notes are article-and-block keyed, update in place, and delete independently", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "draftroom-notes-"));
  process.env.BLOG_DATA_DIR = dataDir;
  const postId = createDraft("Notes");
  const first = savePostNote(postId, "block-a", "First note");
  expect(getPostNote(postId, "block-a")).toMatchObject({ id: first.id, text: "First note" });
  expect(savePostNote(postId, "block-a", "Updated note")).toMatchObject({
    id: first.id,
    text: "Updated note",
  });
  const otherPost = createDraft("Other article");
  savePostNote(otherPost, "block-a", "Other article note");
  expect(getPostNote(postId, "block-a")?.text).toBe("Updated note");
  expect(deletePostNote(postId, "block-a")).toBe(true);
  expect(getPostNote(postId, "block-a")).toBeNull();
  expect(deletePostNote(postId, "block-a")).toBe(false);
  rmSync(dataDir, { recursive: true, force: true });
});

test("note survives block text changes and moves, then disappears when block is deleted", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "draftroom-note-anchor-"));
  process.env.BLOG_DATA_DIR = dataDir;
  const postId = createDraft("Anchors");
  const current = getPostDocument(postId);
  expect(current).not.toBeNull();
  if (!current) throw new Error("Document unavailable for note anchor test");
  const blockA = current.document.blocks[0];
  expect(blockA).toBeDefined();
  if (!blockA) throw new Error("Initial block unavailable for note anchor test");
  const blockB = { type: "paragraph", id: "block-b", segments: [{ text: "second" }] } as const;
  savePostNote(postId, blockA.id, "Writer-owned note");
  const changed = {
    version: 5 as const,
    blocks: [{ ...blockA, segments: [{ text: "edited text" }] }, blockB],
  };
  expect(
    savePostDocument(postId, current.version, changed)?.document.blocks.map((block) => block.id),
  ).toEqual([blockA.id, blockB.id]);
  expect(getPostNote(postId, blockA.id)?.text).toBe("Writer-owned note");

  const moved = getPostDocument(postId);
  expect(moved).not.toBeNull();
  if (!moved) throw new Error("Moved document unavailable");
  expect(
    savePostDocument(postId, moved.version, {
      version: 5,
      blocks: [blockB, { ...blockA, segments: [{ text: "edited text" }] }],
    }),
  ).not.toBeNull();
  expect(getPostNote(postId, blockA.id)?.text).toBe("Writer-owned note");

  const deleting = getPostDocument(postId);
  expect(deleting).not.toBeNull();
  if (!deleting) throw new Error("Document unavailable before block deletion");
  savePostDocument(postId, deleting.version, { version: 5, blocks: [blockB] });
  expect(getPostNote(postId, blockA.id)).toBeNull();
  rmSync(dataDir, { recursive: true, force: true });
});
