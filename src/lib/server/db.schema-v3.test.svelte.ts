import { test, expect } from "vite-plus/test";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { assert } from "assertcheck";

import {
  createDraft,
  deletePosts,
  getPostById,
  getPostDocument,
  setPostStatus,
  updatePostMetadata,
} from "#lib/server/db";

test("v2 single-paragraph document upgrades to v5 preserving text, block id, row version and updated_at", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "qa-v2upgrade-"));
  const dataDir = path.join(root, "blog-data");
  fs.mkdirSync(dataDir, { recursive: true });
  process.env.BLOG_DATA_DIR = dataDir;

  const postId = createDraft("V2 upgrade");
  const dbPath = path.join(dataDir, "blog.db");
  const database = new DatabaseSync(dbPath);

  const beforeRow = database
    .prepare("SELECT version, document_json, updated_at FROM post_documents WHERE post_id = ?")
    .get(postId) as { version: number; document_json: string; updated_at: string };

  const v2Document = {
    version: 2,
    blocks: [{ type: "paragraph", id: "block-id-preserved", text: "v2 paragraph text" }],
  };
  database
    .prepare("UPDATE post_documents SET document_json = ?, updated_at = ? WHERE post_id = ?")
    .run(JSON.stringify(v2Document), beforeRow.updated_at, postId);
  database.close();

  const migrated = getPostDocument(postId);
  expect(migrated).not.toBeNull();
  expect(migrated!.document.version).toBe(5);
  expect(Array.isArray(migrated!.document.blocks)).toBe(true);
  expect(migrated!.document.blocks).toHaveLength(1);
  expect(migrated!.document.blocks[0].type).toBe("paragraph");
  expect(migrated!.document.blocks[0]).toMatchObject({ segments: [{ text: "v2 paragraph text" }] });
  expect(migrated!.document.blocks[0].id).toBe("block-id-preserved");

  const after = new DatabaseSync(dbPath);
  const row = after
    .prepare("SELECT version, document_json, updated_at FROM post_documents WHERE post_id = ?")
    .get(postId) as { version: number; document_json: string; updated_at: string };
  after.close();
  expect(row.version).toBe(beforeRow.version);
  expect(row.updated_at).toBe(beforeRow.updated_at);
  expect(JSON.parse(row.document_json).version).toBe(5);
  expect(JSON.parse(row.document_json).blocks[0].id).toBe("block-id-preserved");
  expect(JSON.parse(row.document_json).blocks[0].segments).toEqual([{ text: "v2 paragraph text" }]);

  const article = getPostById(postId);
  expect(article?.status).toBe("Draft");
  const metadataDatabase = new DatabaseSync(dbPath);
  metadataDatabase
    .prepare("UPDATE posts SET updated_at = '2000-01-01T00:00:00.000Z' WHERE id = ?")
    .run(postId);
  metadataDatabase.close();
  expect(
    updatePostMetadata(postId, {
      title: "Renamed",
      status: "In review",
      createdAt: "2026-12-28T00:00:00.000Z",
    }),
  ).toBe(true);
  expect(getPostById(postId)).toMatchObject({
    title: "Renamed",
    status: "In review",
    created_at: "2026-12-28T00:00:00.000Z",
  });
  const updatedArticle = getPostById(postId);
  assert.notNil(updatedArticle, "Updated article must remain persisted");
  expect(Date.parse(updatedArticle.updated_at)).toBeGreaterThan(
    Date.parse("2000-01-01T00:00:00.000Z"),
  );
  expect(setPostStatus(postId, "Ready")).toBe(true);
  expect(getPostById(postId)?.status).toBe("Ready");
  const secondPostId = createDraft("Bulk status target");
  expect(setPostStatus(secondPostId, "Ready")).toBe(true);
  const bulkDatabase = new DatabaseSync(dbPath);
  expect(
    bulkDatabase.prepare("SELECT COUNT(*) AS count FROM posts WHERE status = 'Ready'").get(),
  ).toEqual({ count: 2 });
  bulkDatabase.close();
  expect(deletePosts([postId, secondPostId])).toBe(2);
  expect(getPostById(postId)).toBeNull();
  expect(getPostById(secondPostId)).toBeNull();
});
