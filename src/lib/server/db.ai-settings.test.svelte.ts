import { test, expect } from "vite-plus/test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  createDraft,
  deleteAiRoute,
  getGlobalAiSettings,
  getPostAiSettings,
  listAiClients,
  listAiRoutes,
  getPostDocument,
  saveAiClient,
  saveAiRoute,
  saveGlobalAiSettings,
  savePostAiSettings,
} from "#lib/server/db";

test("durable ACP settings migration preserves posts and stores clients, routes, globals, and overrides", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "draftroom-ai-settings-"));
  process.env.BLOG_DATA_DIR = dataDir;

  const postId = createDraft("Existing schema-v3 post");
  const database = new DatabaseSync(join(dataDir, "blog.db"));
  const schemaVersion = database.prepare("PRAGMA user_version").get() as { user_version: number };
  expect(schemaVersion.user_version).toBe(5);
  expect(database.prepare("SELECT id FROM posts WHERE id = ?").get(postId)).toBeDefined();
  const postDocumentVersion = database
    .prepare("SELECT version FROM post_documents WHERE post_id = ?")
    .get(postId) as { version: number };
  expect(postDocumentVersion.version).toBe(5);
  expect(getPostDocument(postId)?.document.version).toBe(5);
  expect(listAiClients()).toEqual([]);
  expect(listAiRoutes()).toEqual([]);

  const client = saveAiClient({
    name: "Custom peer",
    note: "Local ACP peer",
    active: true,
  });
  const route = saveAiRoute({
    clientId: client.id,
    name: "Editorial route",
    command: "custom-route",
    args: ["--route"],
    model: "writer-model",
    capability: "text",
    active: true,
    isDefault: true,
    env: { ROUTE_MODE: "draft" },
  });
  const globals = saveGlobalAiSettings({
    tone: "clear",
    guidelines: "Preserve meaning",
    routeId: route.id,
    model: "writer-model",
    thinking: "balanced",
    mode: "proposal",
  });
  const article = savePostAiSettings(postId, {
    override: true,
    routeId: route.id,
    model: "article-model",
    thinking: "deep",
    mode: "rewrite",
    toneOverride: true,
    tone: "Direct and warm",
    guidelines: "Keep the citations.",
  });

  expect(listAiClients()).toEqual([client]);
  expect(listAiRoutes()).toEqual([route]);
  expect(getGlobalAiSettings()).toEqual(globals);
  expect(getPostAiSettings(postId)).toEqual(article);
  expect(deleteAiRoute(route.id)).toBe(true);
  expect(getGlobalAiSettings().routeId).toBeNull();
  expect(getPostAiSettings(postId).routeId).toBeNull();

  const clientColumns = database.prepare("PRAGMA table_info(ai_clients)").all() as {
    name: string;
  }[];
  expect(clientColumns.map((column) => column.name)).not.toContain("command");
  expect(clientColumns.map((column) => column.name)).not.toContain("args_json");
  expect(clientColumns.map((column) => column.name)).not.toContain("env_json");
  database.close();
  rmSync(dataDir, { recursive: true, force: true });
});
