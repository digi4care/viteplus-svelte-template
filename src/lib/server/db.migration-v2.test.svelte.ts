import { expect, test } from "vite-plus/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { listPosts } from "#lib/server/db";

test("schema v2 gains status without changing saved documents or settings rows", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "draftroom-v2-migration-"));
  process.env.BLOG_DATA_DIR = dataDir;
  const path = join(dataDir, "blog.db");
  const database = new DatabaseSync(path);
  database.exec(`
    CREATE TABLE posts (id INTEGER PRIMARY KEY, title TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE post_documents (post_id INTEGER PRIMARY KEY, version INTEGER NOT NULL, document_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE global_ai_settings (id INTEGER PRIMARY KEY, tone TEXT NOT NULL);
    INSERT INTO posts VALUES (9, 'Existing v3 document', '2026-12-01T00:00:00.000Z', '2026-12-02T00:00:00.000Z');
    INSERT INTO post_documents VALUES (9, 4, '{"version":3,"blocks":[{"type":"paragraph","id":"stable","text":"preserved"}]}', '', '');
    INSERT INTO global_ai_settings VALUES (1, 'Keep setting');
    PRAGMA user_version = 2;
  `);
  database.close();

  expect(listPosts()).toMatchObject([{ id: 9, title: "Existing v3 document", status: "Draft" }]);
  const migrated = new DatabaseSync(path);
  expect(migrated.prepare("PRAGMA user_version").get()).toEqual({ user_version: 5 });
  expect(
    migrated.prepare("SELECT document_json FROM post_documents WHERE post_id = 9").get(),
  ).toEqual({
    document_json: '{"version":3,"blocks":[{"type":"paragraph","id":"stable","text":"preserved"}]}',
  });
  expect(migrated.prepare("SELECT tone FROM global_ai_settings WHERE id = 1").get()).toEqual({
    tone: "Keep setting",
  });
  migrated.close();
  rmSync(dataDir, { recursive: true, force: true });
});
