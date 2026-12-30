import { expect, test } from "vite-plus/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getPostAiSettings, listPosts } from "#lib/server/db";

test("schema v4 adds per-post tone fields without changing existing article settings", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "draftroom-v4-tone-migration-"));
  process.env.BLOG_DATA_DIR = dataDir;
  const path = join(dataDir, "blog.db");
  const database = new DatabaseSync(path);
  database.exec(`
    CREATE TABLE posts (
      id INTEGER PRIMARY KEY, title TEXT NOT NULL, status TEXT NOT NULL,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE post_documents (
      post_id INTEGER PRIMARY KEY, version INTEGER NOT NULL, document_json TEXT NOT NULL,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE post_ai_settings (
      post_id INTEGER PRIMARY KEY, override_enabled INTEGER NOT NULL, route_id TEXT,
      model TEXT NOT NULL, thinking TEXT NOT NULL, mode TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    INSERT INTO posts VALUES (23, 'Article', 'Draft', '', '');
    INSERT INTO post_ai_settings VALUES (23, 1, NULL, 'writer-v1', 'balanced', 'proposal', '');
    PRAGMA user_version = 4;
  `);
  database.close();

  expect(listPosts()).toMatchObject([{ id: 23, title: "Article" }]);
  expect(getPostAiSettings(23)).toEqual({
    override: true,
    routeId: null,
    model: "writer-v1",
    thinking: "balanced",
    mode: "proposal",
    toneOverride: false,
    tone: "",
    guidelines: "",
  });

  const migrated = new DatabaseSync(path);
  expect(migrated.prepare("PRAGMA user_version").get()).toEqual({ user_version: 5 });
  migrated.close();
  rmSync(dataDir, { recursive: true, force: true });
});
