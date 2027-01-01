import { expect, test } from "vite-plus/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { listAiClients } from "#lib/server/db";

test("schema v1 migration removes client invocation fields and preserves v1 data", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "draftroom-v1-migration-"));
  process.env.BLOG_DATA_DIR = dataDir;
  const database = new DatabaseSync(join(dataDir, "blog.db"));
  database.exec(`
    CREATE TABLE posts (id INTEGER PRIMARY KEY, title TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE post_documents (post_id INTEGER PRIMARY KEY, version INTEGER NOT NULL, document_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE ai_clients (id TEXT PRIMARY KEY, name TEXT NOT NULL, command TEXT NOT NULL, args_json TEXT NOT NULL, env_json TEXT NOT NULL, active INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL DEFAULT '');
    CREATE TABLE ai_routes (id TEXT PRIMARY KEY, client_id TEXT NOT NULL, name TEXT NOT NULL, command TEXT NOT NULL, args_json TEXT NOT NULL, model TEXT NOT NULL, capability TEXT NOT NULL, active INTEGER NOT NULL, is_default INTEGER NOT NULL, env_json TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL DEFAULT '');
    CREATE TABLE global_ai_settings (id INTEGER PRIMARY KEY, tone TEXT NOT NULL, guidelines TEXT NOT NULL, route_id TEXT, model TEXT NOT NULL, thinking TEXT NOT NULL, mode TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT '');
    CREATE TABLE post_ai_settings (post_id INTEGER PRIMARY KEY, override_enabled INTEGER NOT NULL, route_id TEXT, model TEXT NOT NULL, thinking TEXT NOT NULL, mode TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT '');
    INSERT INTO posts VALUES (1, 'Preserved article', '', '');
    INSERT INTO post_documents VALUES (1, 3, '{"version":3,"blocks":[]}', '', '');
    INSERT INTO ai_clients (id, name, command, args_json, env_json, active) VALUES ('client-1', 'Peer', 'peer', '["--keep"]', '{"KEEP":"yes"}', 1);
    INSERT INTO ai_routes (id, client_id, name, command, args_json, model, capability, active, is_default, env_json) VALUES ('route-1', 'client-1', 'Route', 'route', '[]', 'model', '', 1, 1, '{}');
    INSERT INTO global_ai_settings (id, tone, guidelines, model, thinking, mode) VALUES (1, '', '', '', '', '');
    INSERT INTO post_ai_settings (post_id, override_enabled, model, thinking, mode) VALUES (1, 0, '', '', '');
    PRAGMA user_version = 1;
  `);
  database.close();

  expect(listAiClients()).toEqual([{ id: "client-1", name: "Peer", note: "", active: true }]);
  const migrated = new DatabaseSync(join(dataDir, "blog.db"));
  const version = migrated.prepare("PRAGMA user_version").get() as { user_version: number };
  expect(version.user_version).toBe(5);
  const columns = migrated.prepare("PRAGMA table_info(ai_clients)").all() as { name: string }[];
  expect(columns.map((column) => column.name)).toEqual([
    "id",
    "name",
    "active",
    "created_at",
    "updated_at",
    "note",
  ]);
  expect(migrated.prepare("SELECT title, status FROM posts WHERE id = 1").get()).toEqual({
    title: "Preserved article",
    status: "Draft",
  });
  expect(migrated.prepare("SELECT version FROM post_documents WHERE post_id = 1").get()).toEqual({
    version: 3,
  });
  expect(migrated.prepare("SELECT id FROM ai_routes WHERE id = 'route-1'").get()).toBeDefined();
  expect(migrated.prepare("SELECT id FROM global_ai_settings WHERE id = 1").get()).toBeDefined();
  expect(
    migrated.prepare("SELECT post_id FROM post_ai_settings WHERE post_id = 1").get(),
  ).toBeDefined();
  migrated.close();
  rmSync(dataDir, { recursive: true, force: true });
});
