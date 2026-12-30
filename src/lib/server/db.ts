import { randomUUID } from "node:crypto";
import { assert } from "assertcheck";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type PostStatus = "Draft" | "In review" | "Ready";

type PostRow = {
  id: number;
  title: string;
  status: PostStatus;
  created_at: string;
  updated_at: string;
};

type ParagraphBlock = {
  type: "paragraph";
  id: string;
  text: string;
};

type HeadingBlock = {
  type: "heading";
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
};

type QuoteBlock = { type: "quote"; id: string; text: string };
type ListBlock =
  | { type: "list"; id: string; items: string[] }
  | { type: "ordered-list"; id: string; items: string[] };
type TaskBlock = { type: "task-list"; id: string; items: { text: string; checked: boolean }[] };
type CodeBlock = { type: "code"; id: string; text: string };
type DividerBlock = { type: "divider"; id: string };
type PostBlock =
  | ParagraphBlock
  | HeadingBlock
  | QuoteBlock
  | ListBlock
  | TaskBlock
  | CodeBlock
  | DividerBlock;

type PostDocument = {
  version: 4;
  blocks: PostBlock[];
};

type LegacyParagraphBlockV1 = {
  type: "paragraph";
  text: string;
  id?: unknown;
};

type LegacyPostDocumentV1 = {
  version: 1;
  blocks: [LegacyParagraphBlockV1];
};

type LegacyParagraphBlockV2 = {
  type: "paragraph";
  id: string;
  text: string;
};

type LegacyPostDocumentV2 = {
  version: 2;
  blocks: [LegacyParagraphBlockV2];
};

type LegacyPostDocumentV3 = {
  version: 3;
  blocks: { type: "paragraph" | "heading"; id: string; text: string }[];
};

type PostDocumentRow = {
  postId: number;
  version: number;
  document: PostDocument;
};

let db: DatabaseSync | null = null;

function createInitialDocument(): PostDocument {
  return {
    version: 4,
    blocks: [{ type: "paragraph", id: randomUUID(), text: "" }],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isParagraphBlock(value: unknown): value is ParagraphBlock {
  if (!isRecord(value)) return false;
  return (
    value.type === "paragraph" &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    typeof value.text === "string"
  );
}

function isHeadingBlock(value: unknown): value is HeadingBlock {
  if (!isRecord(value)) return false;
  return (
    value.type === "heading" &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    typeof value.text === "string" &&
    typeof value.level === "number" &&
    [1, 2, 3, 4, 5, 6].includes(value.level)
  );
}

function isPostBlock(value: unknown): value is PostBlock {
  if (!isRecord(value) || typeof value.id !== "string" || value.id.length === 0) return false;
  if (value.type === "paragraph" || value.type === "quote" || value.type === "code") {
    return typeof value.text === "string";
  }
  if (value.type === "heading") return isHeadingBlock(value);
  if (value.type === "list" || value.type === "ordered-list") {
    return Array.isArray(value.items) && value.items.every((item) => typeof item === "string");
  }
  if (value.type === "task-list") {
    return (
      Array.isArray(value.items) &&
      value.items.every(
        (item) =>
          isRecord(item) && typeof item.text === "string" && typeof item.checked === "boolean",
      )
    );
  }
  return value.type === "divider";
}

export function postBlockText(block: PostBlock): string {
  if (block.type === "divider") return "";
  if (block.type === "list" || block.type === "ordered-list") return block.items.join("\n");
  if (block.type === "task-list") return block.items.map((item) => item.text).join("\n");
  if (
    block.type === "paragraph" ||
    block.type === "heading" ||
    block.type === "quote" ||
    block.type === "code"
  )
    return block.text;
  throw new Error("Unsupported block type");
}

function hasUniqueBlockIds(blocks: PostBlock[]): boolean {
  const ids = new Set<string>();
  for (const block of blocks) {
    if (ids.has(block.id)) return false;
    ids.add(block.id);
  }
  return true;
}

function isPostDocument(value: unknown): value is PostDocument {
  if (!isRecord(value)) return false;
  if (value.version !== 4) return false;
  if (!Array.isArray(value.blocks)) return false;
  if (!value.blocks.every(isPostBlock)) return false;
  return hasUniqueBlockIds(value.blocks as PostBlock[]);
}

function isLegacyPostDocumentV1(value: unknown): value is LegacyPostDocumentV1 {
  if (!isRecord(value)) return false;
  if (value.version !== 1) return false;
  if (!Array.isArray(value.blocks) || value.blocks.length !== 1) return false;
  const block = value.blocks[0];
  if (!isRecord(block)) return false;
  return block.type === "paragraph" && typeof block.text === "string";
}

function isLegacyPostDocumentV2(value: unknown): value is LegacyPostDocumentV2 {
  if (!isRecord(value)) return false;
  if (value.version !== 2) return false;
  if (!Array.isArray(value.blocks) || value.blocks.length !== 1) return false;
  return isParagraphBlock(value.blocks[0]);
}

function migrateLegacyPostDocumentV1(document: LegacyPostDocumentV1): PostDocument {
  const legacyBlock = document.blocks[0];
  const id =
    typeof legacyBlock.id === "string" && legacyBlock.id.length > 0 ? legacyBlock.id : randomUUID();
  return {
    version: 4,
    blocks: [
      {
        type: "paragraph",
        id,
        text: legacyBlock.text,
      },
    ],
  };
}

function migrateLegacyPostDocumentV2(document: LegacyPostDocumentV2): PostDocument {
  const block = document.blocks[0];
  return {
    version: 4,
    blocks: [
      {
        type: "paragraph",
        id: block.id,
        text: block.text,
      },
    ],
  };
}

function isLegacyPostDocumentV3(value: unknown): value is LegacyPostDocumentV3 {
  if (!isRecord(value) || value.version !== 3 || !Array.isArray(value.blocks)) return false;
  return value.blocks.every(
    (block) =>
      isRecord(block) &&
      (block.type === "paragraph" || block.type === "heading") &&
      typeof block.id === "string" &&
      block.id.length > 0 &&
      typeof block.text === "string",
  );
}

function migratePostDocument(value: unknown): PostDocument | null {
  if (isPostDocument(value)) return value;
  if (isLegacyPostDocumentV3(value))
    return {
      version: 4,
      blocks: value.blocks.map((block): PostBlock =>
        block.type === "heading"
          ? { type: "heading", id: block.id, text: block.text, level: 2 }
          : { type: "paragraph", id: block.id, text: block.text },
      ),
    };
  if (isLegacyPostDocumentV2(value)) return migrateLegacyPostDocumentV2(value);
  if (isLegacyPostDocumentV1(value)) return migrateLegacyPostDocumentV1(value);
  return null;
}

function resolveDataDir(): string {
  const configured = process.env.BLOG_DATA_DIR?.trim();
  if (configured) return resolve(configured);

  const xdgDataHome = process.env.XDG_DATA_HOME?.trim() || join(homedir(), ".local", "share");
  return join(xdgDataHome, "ai-content-writer-svelte");
}

function getDb(): DatabaseSync {
  if (db) return db;

  const dataDir = resolveDataDir();
  mkdirSync(dataDir, { recursive: true });

  const dbPath = join(dataDir, "blog.db");
  const nextDb = new DatabaseSync(dbPath);
  nextDb.exec("PRAGMA foreign_keys = ON;");
  nextDb.exec("PRAGMA journal_mode = WAL;");
  nextDb.exec("PRAGMA busy_timeout = 5000;");
  nextDb.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);
  nextDb.exec(`
    CREATE TABLE IF NOT EXISTS post_documents (
      post_id INTEGER PRIMARY KEY,
      version INTEGER NOT NULL,
      document_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    );
  `);

  const schemaVersionRow = nextDb.prepare("PRAGMA user_version").get();
  assert.object(schemaVersionRow, "SQLite schema version query must return a row");
  const schemaVersion = Number(schemaVersionRow.user_version);
  assert.integer(schemaVersion, "SQLite schema version must be an integer");
  assert.includes([0, 1, 2, 3, 4, 5], schemaVersion, "Unsupported database schema version");
  if (schemaVersion === 0) {
    nextDb.exec("BEGIN IMMEDIATE;");
    try {
      nextDb.exec(`
        CREATE TABLE ai_clients (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          active INTEGER NOT NULL CHECK (active IN (0, 1)),
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
        CREATE TABLE ai_routes (
          id TEXT PRIMARY KEY,
          client_id TEXT NOT NULL REFERENCES ai_clients(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          command TEXT NOT NULL,
          args_json TEXT NOT NULL,
          model TEXT NOT NULL,
          capability TEXT NOT NULL,
          active INTEGER NOT NULL CHECK (active IN (0, 1)),
          is_default INTEGER NOT NULL CHECK (is_default IN (0, 1)),
          env_json TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
        CREATE UNIQUE INDEX ai_routes_one_default ON ai_routes(is_default) WHERE is_default = 1;
        CREATE TABLE global_ai_settings (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          tone TEXT NOT NULL,
          guidelines TEXT NOT NULL,
          route_id TEXT REFERENCES ai_routes(id) ON DELETE SET NULL,
          model TEXT NOT NULL,
          thinking TEXT NOT NULL,
          mode TEXT NOT NULL,
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
        CREATE TABLE post_ai_settings (
          post_id INTEGER PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
          override_enabled INTEGER NOT NULL CHECK (override_enabled IN (0, 1)),
          route_id TEXT REFERENCES ai_routes(id) ON DELETE SET NULL,
          model TEXT NOT NULL,
          thinking TEXT NOT NULL,
          mode TEXT NOT NULL,
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
        INSERT INTO global_ai_settings (id, tone, guidelines, model, thinking, mode)
        VALUES (1, '', '', '', '', '');
        PRAGMA user_version = 2;
      `);
      nextDb.exec("COMMIT;");
    } catch (error) {
      nextDb.exec("ROLLBACK;");
      nextDb.close();
      throw error;
    }
  }
  if (schemaVersion === 1) {
    nextDb.exec("BEGIN IMMEDIATE;");
    try {
      nextDb.exec(`
        ALTER TABLE ai_clients DROP COLUMN command;
        ALTER TABLE ai_clients DROP COLUMN args_json;
        ALTER TABLE ai_clients DROP COLUMN env_json;
        ALTER TABLE ai_clients ADD COLUMN note TEXT NOT NULL DEFAULT '';
        PRAGMA user_version = 2;
      `);
      nextDb.exec("COMMIT;");
    } catch (error) {
      nextDb.exec("ROLLBACK;");
      nextDb.close();
      throw error;
    }
  }

  if (schemaVersion <= 2) {
    nextDb.exec("BEGIN IMMEDIATE;");
    try {
      nextDb.exec(`
        ALTER TABLE posts ADD COLUMN status TEXT NOT NULL DEFAULT 'Draft'
          CHECK (status IN ('Draft', 'In review', 'Ready'));
        PRAGMA user_version = 3;
      `);
      nextDb.exec("COMMIT;");
    } catch (error) {
      nextDb.exec("ROLLBACK;");
      nextDb.close();
      throw error;
    }
  }

  if (schemaVersion <= 3) {
    nextDb.exec("BEGIN IMMEDIATE;");
    try {
      nextDb.exec(`
        CREATE TABLE notes (
          id TEXT PRIMARY KEY,
          post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
          block_id TEXT NOT NULL,
          text TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
          UNIQUE (post_id, block_id)
        );
        PRAGMA user_version = 4;
      `);
      nextDb.exec("COMMIT;");
    } catch (error) {
      nextDb.exec("ROLLBACK;");
      nextDb.close();
      throw error;
    }
  }

  if (schemaVersion <= 4) {
    nextDb.exec("BEGIN IMMEDIATE;");
    try {
      nextDb.exec(`
        CREATE TABLE IF NOT EXISTS post_ai_settings (
          post_id INTEGER PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
          override_enabled INTEGER NOT NULL CHECK (override_enabled IN (0, 1)),
          route_id TEXT REFERENCES ai_routes(id) ON DELETE SET NULL,
          model TEXT NOT NULL DEFAULT '',
          thinking TEXT NOT NULL DEFAULT '',
          mode TEXT NOT NULL DEFAULT '',
          updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        );
        ALTER TABLE post_ai_settings ADD COLUMN tone_override INTEGER NOT NULL DEFAULT 0
          CHECK (tone_override IN (0, 1));
        ALTER TABLE post_ai_settings ADD COLUMN tone TEXT NOT NULL DEFAULT '';
        ALTER TABLE post_ai_settings ADD COLUMN guidelines TEXT NOT NULL DEFAULT '';
        PRAGMA user_version = 5;
      `);
      nextDb.exec("COMMIT;");
    } catch (error) {
      nextDb.exec("ROLLBACK;");
      nextDb.close();
      throw error;
    }
  }

  db = nextDb;
  return db;
}

export function listPosts(): PostRow[] {
  const statement = getDb().prepare(`
    SELECT id, title, status, created_at, updated_at
    FROM posts
    ORDER BY updated_at DESC, id DESC
  `);

  return statement.all() as PostRow[];
}

export function getPostById(id: number): PostRow | null {
  const statement = getDb().prepare(`
    SELECT id, title, status, created_at, updated_at
    FROM posts
    WHERE id = ?
  `);

  const row = statement.get(id) as PostRow | undefined;
  return row ?? null;
}

export function updatePostMetadata(
  postId: number,
  values: { title: string; status: PostStatus; createdAt: string },
): boolean {
  const database = getDb();
  const result = database
    .prepare(`
    UPDATE posts
    SET title = ?, status = ?, created_at = ?,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND (title <> ? OR status <> ? OR created_at <> ?)
  `)
    .run(
      values.title,
      values.status,
      values.createdAt,
      postId,
      values.title,
      values.status,
      values.createdAt,
    );
  return Number(result.changes) === 1;
}

export function setPostStatus(postId: number, status: PostStatus): boolean {
  const database = getDb();
  const result = database
    .prepare(`
    UPDATE posts SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND status <> ?
  `)
    .run(status, postId, status);
  return Number(result.changes) === 1;
}

export function deletePosts(postIds: number[]): number {
  assert.all(
    postIds,
    (postId) => Number.isSafeInteger(postId) && postId > 0,
    "Article ids must be positive safe integers",
  );
  if (postIds.length === 0) return 0;
  const database = getDb();
  const placeholders = postIds.map(() => "?").join(",");
  const result = database
    .prepare(`DELETE FROM posts WHERE id IN (${placeholders})`)
    .run(...postIds);
  return Number(result.changes);
}

export function createDraft(title: string): number {
  const database = getDb();
  database.exec("BEGIN IMMEDIATE;");
  try {
    const insertPost = database.prepare(`
      INSERT INTO posts (title, status)
      VALUES (?, 'Draft')
    `);
    const result = insertPost.run(title);
    const postId = Number(result.lastInsertRowid);
    assert.withinRange(
      postId,
      1,
      Number.MAX_SAFE_INTEGER,
      "Inserted post id must be a safe positive integer",
    );

    const insertDocument = database.prepare(`
      INSERT INTO post_documents (post_id, version, document_json)
      VALUES (?, ?, ?)
    `);
    const document = createInitialDocument();
    insertDocument.run(postId, document.version, JSON.stringify(document));

    database.exec("COMMIT;");
    return postId;
  } catch (error) {
    database.exec("ROLLBACK;");
    throw error;
  }
}

export function getPostDocument(postId: number): PostDocumentRow | null {
  const database = getDb();
  const row = database
    .prepare(
      `
      SELECT post_id, version, document_json
      FROM post_documents
      WHERE post_id = ?
    `,
    )
    .get(postId) as { post_id: number; version: number; document_json: string } | undefined;
  if (!row) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(row.document_json);
  } catch {
    return null;
  }

  if (isPostDocument(parsed)) {
    return {
      postId: row.post_id,
      version: row.version,
      document: parsed,
    };
  }

  const migrated = migratePostDocument(parsed);
  if (!migrated) return null;

  const migratedJson = JSON.stringify(migrated);

  database.exec("BEGIN IMMEDIATE;");
  try {
    const result = database
      .prepare(
        `
        UPDATE post_documents
        SET document_json = ?
        WHERE post_id = ? AND version = ? AND document_json = ?
      `,
      )
      .run(migratedJson, postId, row.version, row.document_json);

    if (Number(result.changes) === 1) {
      database.exec("COMMIT;");
      return {
        postId: row.post_id,
        version: row.version,
        document: migrated,
      };
    }

    database.exec("ROLLBACK;");
  } catch (error) {
    database.exec("ROLLBACK;");
    throw error;
  }

  const refreshed = database
    .prepare(
      `
      SELECT post_id, version, document_json
      FROM post_documents
      WHERE post_id = ?
    `,
    )
    .get(postId) as { post_id: number; version: number; document_json: string } | undefined;
  if (!refreshed) return null;

  try {
    const refreshedParsed = JSON.parse(refreshed.document_json) as unknown;
    if (!isPostDocument(refreshedParsed)) return null;
    return {
      postId: refreshed.post_id,
      version: refreshed.version,
      document: refreshedParsed,
    };
  } catch {
    return null;
  }
}

export type PostNote = {
  id: string;
  postId: number;
  blockId: string;
  text: string;
  createdAt: string;
  updatedAt: string;
};

function noteFromRow(row: {
  id: string;
  post_id: number;
  block_id: string;
  text: string;
  created_at: string;
  updated_at: string;
}): PostNote {
  return {
    id: row.id,
    postId: row.post_id,
    blockId: row.block_id,
    text: row.text,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listPostNotes(postId: number): PostNote[] {
  const rows = getDb()
    .prepare(
      `SELECT id, post_id, block_id, text, created_at, updated_at
       FROM notes WHERE post_id = ? ORDER BY created_at, id`,
    )
    .all(postId) as {
    id: string;
    post_id: number;
    block_id: string;
    text: string;
    created_at: string;
    updated_at: string;
  }[];
  return rows.map(noteFromRow);
}

export function getPostNote(postId: number, blockId: string): PostNote | null {
  const row = getDb()
    .prepare(
      `SELECT id, post_id, block_id, text, created_at, updated_at
       FROM notes WHERE post_id = ? AND block_id = ?`,
    )
    .get(postId, blockId) as
    | {
        id: string;
        post_id: number;
        block_id: string;
        text: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;
  return row ? noteFromRow(row) : null;
}

export function savePostNote(postId: number, blockId: string, text: string): PostNote {
  assert.notEmpty(blockId, "Note block id must not be empty");
  assert.notEmpty(text.trim(), "Note text must not be empty");
  const database = getDb();
  const id = randomUUID();
  database
    .prepare(
      `INSERT INTO notes (id, post_id, block_id, text)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(post_id, block_id) DO UPDATE SET
         text = excluded.text,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
    )
    .run(id, postId, blockId, text.trim());
  const note = getPostNote(postId, blockId);
  assert.notNil(note, "Saved note must be readable");
  return note;
}

export function deletePostNote(postId: number, blockId: string): boolean {
  const result = getDb()
    .prepare("DELETE FROM notes WHERE post_id = ? AND block_id = ?")
    .run(postId, blockId);
  return Number(result.changes) === 1;
}

export function isValidPostDocument(value: unknown): value is PostDocument {
  return isPostDocument(value);
}

export function savePostDocument(
  postId: number,
  expectedVersion: number,
  document: PostDocument,
): PostDocumentRow | null {
  if (!isPostDocument(document)) return null;

  const database = getDb();
  database.exec("BEGIN IMMEDIATE;");
  try {
    const current = database
      .prepare(
        `
        SELECT post_id, version
        FROM post_documents
        WHERE post_id = ?
      `,
      )
      .get(postId) as { post_id: number; version: number } | undefined;

    if (!current || current.version !== expectedVersion) {
      database.exec("ROLLBACK;");
      return null;
    }

    const nextVersion = expectedVersion + 1;
    const updated = database
      .prepare(
        `
        UPDATE post_documents
        SET version = ?, document_json = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE post_id = ? AND version = ?
      `,
      )
      .run(nextVersion, JSON.stringify(document), postId, expectedVersion);

    if (Number(updated.changes) !== 1) {
      database.exec("ROLLBACK;");
      return null;
    }

    const blockIds = document.blocks.map((block) => block.id);
    if (blockIds.length === 0) {
      database.prepare("DELETE FROM notes WHERE post_id = ?").run(postId);
    } else {
      const placeholders = blockIds.map(() => "?").join(",");
      database
        .prepare(`DELETE FROM notes WHERE post_id = ? AND block_id NOT IN (${placeholders})`)
        .run(postId, ...blockIds);
    }

    database
      .prepare(
        `
        UPDATE posts
        SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE id = ?
      `,
      )
      .run(postId);

    database.exec("COMMIT;");
    return {
      postId,
      version: nextVersion,
      document,
    };
  } catch (error) {
    database.exec("ROLLBACK;");
    throw error;
  }
}

export type { HeadingBlock, ParagraphBlock, PostBlock, PostDocument, PostDocumentRow, PostRow };

export type AiClient = {
  id: string;
  name: string;
  note: string;
  active: boolean;
};

export type AiRoute = {
  id: string;
  clientId: string;
  name: string;
  command: string;
  args: string[];
  model: string;
  capability: string;
  active: boolean;
  isDefault: boolean;
  env: Record<string, string>;
};

export type GlobalAiSettings = {
  tone: string;
  guidelines: string;
  routeId: string | null;
  model: string;
  thinking: string;
  mode: string;
};

export type PostAiSettings = {
  override: boolean;
  routeId: string | null;
  model: string;
  thinking: string;
  mode: string;
  toneOverride: boolean;
  tone: string;
  guidelines: string;
};

type ClientSqlRow = Omit<AiClient, "active"> & { active: number };
type RouteSqlRow = {
  id: string;
  client_id: string;
  name: string;
  command: string;
  args_json: string;
  model: string;
  capability: string;
  active: number;
  is_default: number;
  env_json: string;
};

function parseStoredJson(value: string, label: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch (cause) {
    throw new Error(`Corrupt ${label} JSON in database`, { cause });
  }
}

function parseStoredArgs(value: string, label: string): string[] {
  const parsed = parseStoredJson(value, label);
  assert.array(parsed, `${label} must be a JSON array`);
  assert.all(parsed, (item) => typeof item === "string", `${label} must contain strings`);
  return parsed;
}

function parseStoredEnv(value: string, label: string): Record<string, string> {
  const parsed = parseStoredJson(value, label);
  assert.object(parsed, `${label} must be a JSON object`);
  const entries = Object.entries(parsed);
  assert.all(
    entries,
    (entry): entry is [string, string] => typeof entry[1] === "string",
    `${label} values must be strings`,
  );
  return Object.fromEntries(entries);
}

function mapClient(row: ClientSqlRow): AiClient {
  return { id: row.id, name: row.name, note: row.note, active: row.active === 1 };
}

function mapRoute(row: RouteSqlRow): AiRoute {
  return {
    id: row.id,
    clientId: row.client_id,
    name: row.name,
    command: row.command,
    args: parseStoredArgs(row.args_json, "route args"),
    model: row.model,
    capability: row.capability,
    active: row.active === 1,
    isDefault: row.is_default === 1,
    env: parseStoredEnv(row.env_json, "route env"),
  };
}

export function listAiClients(): AiClient[] {
  const rows = getDb()
    .prepare("SELECT * FROM ai_clients ORDER BY name, id")
    .all() as ClientSqlRow[];
  return rows.map(mapClient);
}

export function saveAiClient(input: Omit<AiClient, "id">, id: string = randomUUID()): AiClient {
  const database = getDb();
  database
    .prepare(`INSERT INTO ai_clients (id, name, note, active)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, note=excluded.note, active=excluded.active,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`)
    .run(id, input.name, input.note, input.active ? 1 : 0);
  const row = database.prepare("SELECT * FROM ai_clients WHERE id = ?").get(id) as
    | ClientSqlRow
    | undefined;
  if (!row) throw new Error("Saved ACP client could not be read back");
  return mapClient(row);
}

export function deleteAiClient(id: string): boolean {
  const result = getDb().prepare("DELETE FROM ai_clients WHERE id = ?").run(id);
  return Number(result.changes) === 1;
}

export function listAiRoutes(): AiRoute[] {
  const rows = getDb().prepare("SELECT * FROM ai_routes ORDER BY name, id").all() as RouteSqlRow[];
  return rows.map(mapRoute);
}

export function saveAiRoute(input: Omit<AiRoute, "id">, id: string = randomUUID()): AiRoute {
  const database = getDb();
  database.exec("BEGIN IMMEDIATE;");
  try {
    if (input.isDefault)
      database.prepare("UPDATE ai_routes SET is_default = 0 WHERE is_default = 1").run();
    database
      .prepare(`INSERT INTO ai_routes
      (id, client_id, name, command, args_json, model, capability, active, is_default, env_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET client_id=excluded.client_id, name=excluded.name,
      command=excluded.command, args_json=excluded.args_json, model=excluded.model,
      capability=excluded.capability, active=excluded.active, is_default=excluded.is_default,
      env_json=excluded.env_json, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`)
      .run(
        id,
        input.clientId,
        input.name,
        input.command,
        JSON.stringify(input.args),
        input.model,
        input.capability,
        input.active ? 1 : 0,
        input.isDefault ? 1 : 0,
        JSON.stringify(input.env),
      );
    const row = database.prepare("SELECT * FROM ai_routes WHERE id = ?").get(id) as
      | RouteSqlRow
      | undefined;
    if (!row) throw new Error("Saved ACP route could not be read back");
    database.exec("COMMIT;");
    return mapRoute(row);
  } catch (error) {
    database.exec("ROLLBACK;");
    throw error;
  }
}

export function deleteAiRoute(id: string): boolean {
  const result = getDb().prepare("DELETE FROM ai_routes WHERE id = ?").run(id);
  return Number(result.changes) === 1;
}

export function getGlobalAiSettings(): GlobalAiSettings {
  const row = getDb()
    .prepare(
      "SELECT tone, guidelines, route_id, model, thinking, mode FROM global_ai_settings WHERE id = 1",
    )
    .get() as
    | {
        tone: string;
        guidelines: string;
        route_id: string | null;
        model: string;
        thinking: string;
        mode: string;
      }
    | undefined;
  if (!row) throw new Error("Global AI settings row is missing");
  return {
    tone: row.tone,
    guidelines: row.guidelines,
    routeId: row.route_id,
    model: row.model,
    thinking: row.thinking,
    mode: row.mode,
  };
}

export function saveGlobalAiSettings(input: GlobalAiSettings): GlobalAiSettings {
  getDb()
    .prepare(`UPDATE global_ai_settings SET tone=?, guidelines=?, route_id=?, model=?, thinking=?, mode=?,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id=1`)
    .run(input.tone, input.guidelines, input.routeId, input.model, input.thinking, input.mode);
  return getGlobalAiSettings();
}

export function getPostAiSettings(postId: number): PostAiSettings {
  const row = getDb()
    .prepare(
      "SELECT override_enabled, route_id, model, thinking, mode, tone_override, tone, guidelines FROM post_ai_settings WHERE post_id = ?",
    )
    .get(postId) as
    | {
        override_enabled: number;
        route_id: string | null;
        model: string;
        thinking: string;
        mode: string;
        tone_override: number;
        tone: string;
        guidelines: string;
      }
    | undefined;
  if (!row)
    return {
      override: false,
      routeId: null,
      model: "",
      thinking: "",
      mode: "",
      toneOverride: false,
      tone: "",
      guidelines: "",
    };
  return {
    override: row.override_enabled === 1,
    routeId: row.route_id,
    model: row.model,
    thinking: row.thinking,
    mode: row.mode,
    toneOverride: row.tone_override === 1,
    tone: row.tone,
    guidelines: row.guidelines,
  };
}

export function savePostAiSettings(postId: number, input: PostAiSettings): PostAiSettings {
  getDb()
    .prepare(`INSERT INTO post_ai_settings (post_id, override_enabled, route_id, model, thinking, mode, tone_override, tone, guidelines)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(post_id) DO UPDATE SET override_enabled=excluded.override_enabled,
    route_id=excluded.route_id, model=excluded.model, thinking=excluded.thinking, mode=excluded.mode,
    tone_override=excluded.tone_override, tone=excluded.tone, guidelines=excluded.guidelines,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`)
    .run(
      postId,
      input.override ? 1 : 0,
      input.routeId,
      input.model,
      input.thinking,
      input.mode,
      input.toneOverride ? 1 : 0,
      input.tone,
      input.guidelines,
    );
  return getPostAiSettings(postId);
}
