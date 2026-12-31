import { test, expect } from "vite-plus/test";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { createDraft, getPostDocument } from "#lib/server/db";

test("legacy v1 document migrates to v5 preserving text and row metadata", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "qa-legacy-"));
  const dataDir = path.join(root, "blog-data");
  fs.mkdirSync(dataDir, { recursive: true });
  process.env.BLOG_DATA_DIR = dataDir;

  const postId = createDraft("Legacy migration");
  const dbPath = path.join(dataDir, "blog.db");
  const database = new DatabaseSync(dbPath);

  const beforeRow = database
    .prepare("SELECT version, document_json, updated_at FROM post_documents WHERE post_id = ?")
    .get(postId) as { version: number; document_json: string; updated_at: string };

  const v1Document = {
    version: 1,
    blocks: [{ type: "paragraph", text: "legacy paragraph text" }],
  };
  database
    .prepare("UPDATE post_documents SET document_json = ?, updated_at = ? WHERE post_id = ?")
    .run(JSON.stringify(v1Document), beforeRow.updated_at, postId);
  database.close();

  const migrated = getPostDocument(postId);
  expect(migrated).not.toBeNull();
  expect(migrated!.document.version).toBe(5);
  expect(migrated!.document.blocks[0].type).toBe("paragraph");
  expect(migrated!.document.blocks[0]).toMatchObject({
    type: "paragraph",
    segments: [{ text: "legacy paragraph text" }],
  });
  const migratedId = migrated!.document.blocks[0].id;
  expect(typeof migratedId).toBe("string");
  expect((migratedId as string).length).toBeGreaterThan(0);

  const afterFirst = new DatabaseSync(dbPath);
  const firstRow = afterFirst
    .prepare("SELECT version, document_json, updated_at FROM post_documents WHERE post_id = ?")
    .get(postId) as { version: number; document_json: string; updated_at: string };
  afterFirst.close();
  expect(firstRow.version).toBe(beforeRow.version);
  expect(firstRow.updated_at).toBe(beforeRow.updated_at);

  const second = getPostDocument(postId);
  expect(second).not.toBeNull();
  expect(second!.document.blocks[0].id).toBe(migratedId);
  expect(second!.document.blocks[0]).toMatchObject({
    segments: [{ text: "legacy paragraph text" }],
  });

  const afterSecond = new DatabaseSync(dbPath);
  const secondRow = afterSecond
    .prepare("SELECT version, document_json, updated_at FROM post_documents WHERE post_id = ?")
    .get(postId) as { version: number; document_json: string; updated_at: string };
  afterSecond.close();
  expect(secondRow.updated_at).toBe(firstRow.updated_at);
  expect(secondRow.document_json).toBe(firstRow.document_json);
});
