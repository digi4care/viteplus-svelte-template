import { expect, test } from "vite-plus/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { listPosts } from "#lib/server/db";

test("schema v3 gains notes while existing posts and documents remain intact", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "draftroom-v3-notes-migration-"));
  process.env.BLOG_DATA_DIR = dataDir;
  const path = join(dataDir, "blog.db");
  const database = new DatabaseSync(path);
  database.exec(`
    CREATE TABLE posts (id INTEGER PRIMARY KEY, title TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE post_documents (post_id INTEGER PRIMARY KEY, version INTEGER NOT NULL, document_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    INSERT INTO posts VALUES (17, 'Existing article', 'Ready', '2026-12-01', '2026-12-02');
    INSERT INTO post_documents VALUES (17, 8, '{"version":4,"blocks":[{"type":"paragraph","id":"stable-block","text":"keep me"}]}', '', '');
    PRAGMA user_version = 3;
  `);
  database.close();

  expect(listPosts()).toMatchObject([{ id: 17, title: "Existing article", status: "Ready" }]);
  const migrated = new DatabaseSync(path);
  expect(migrated.prepare("PRAGMA user_version").get()).toEqual({ user_version: 5 });
  const articleSettingsColumns = migrated.prepare("PRAGMA table_info(post_ai_settings)").all() as {
    name: string;
  }[];
  expect(articleSettingsColumns.map((column) => column.name)).toContain("tone_override");
  expect(articleSettingsColumns.map((column) => column.name)).toContain("tone");
  expect(articleSettingsColumns.map((column) => column.name)).toContain("guidelines");
  expect(
    migrated.prepare("SELECT document_json FROM post_documents WHERE post_id = 17").get(),
  ).toEqual({
    document_json:
      '{"version":4,"blocks":[{"type":"paragraph","id":"stable-block","text":"keep me"}]}',
  });
  expect(migrated.prepare("PRAGMA table_info(notes)").all()).toMatchObject([
    { name: "id" },
    { name: "post_id" },
    { name: "block_id" },
    { name: "text" },
    { name: "created_at" },
    { name: "updated_at" },
  ]);
  migrated.close();
  rmSync(dataDir, { recursive: true, force: true });
});
