import { randomUUID } from "node:crypto";
import { t as K } from "./dist.js";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { a as isSafeCssColor, l as textToSegments, o as isSafeLinkUrl, s as isHeadingLevel, t as blockPlainText } from "./markdown.js";
// src/lib/server/db.ts
var db = null;
function createInitialDocument() {
	return {
		version: 5,
		blocks: [{
			type: "paragraph",
			id: randomUUID(),
			segments: []
		}]
	};
}
function isRecord(value) {
	return typeof value === "object" && value !== null;
}
function isSegment(value) {
	if (!isRecord(value)) return false;
	if (typeof value.text !== "string") return false;
	if (value.bold !== void 0 && typeof value.bold !== "boolean") return false;
	if (value.italic !== void 0 && typeof value.italic !== "boolean") return false;
	if (value.strike !== void 0 && typeof value.strike !== "boolean") return false;
	if (value.code !== void 0 && typeof value.code !== "boolean") return false;
	if (value.link !== void 0 && !isSafeLinkUrl(value.link)) return false;
	if (value.color !== void 0 && !isSafeCssColor(value.color)) return false;
	if (value.background !== void 0 && !isSafeCssColor(value.background)) return false;
	return true;
}
function isSegments(value) {
	return Array.isArray(value) && value.every(isSegment);
}
function isPostBlock(value) {
	if (!isRecord(value) || typeof value.id !== "string" || value.id.length === 0) return false;
	switch (value.type) {
		case "paragraph":
		case "quote": return isSegments(value.segments);
		case "heading": return typeof value.level === "number" && isHeadingLevel(value.level) && isSegments(value.segments);
		case "list":
		case "ordered-list": return Array.isArray(value.items) && value.items.every(isSegments);
		case "task-list": return Array.isArray(value.items) && value.items.every((item) => isRecord(item) && isSegments(item.text) && typeof item.checked === "boolean");
		case "code": return typeof value.text === "string";
		case "table": return isSegmentsArrayOfSegments(value.header) && Array.isArray(value.rows) && value.rows.every(isSegmentsArrayOfSegments);
		case "image": return typeof value.alt === "string" && typeof value.url === "string";
		case "divider": return true;
		default: return false;
	}
}
function isSegmentsArrayOfSegments(value) {
	return Array.isArray(value) && value.every(isSegments);
}
function postBlockText(block) {
	return blockPlainText(block);
}
function hasUniqueBlockIds(blocks) {
	const ids = /* @__PURE__ */ new Set();
	for (const block of blocks) {
		if (ids.has(block.id)) return false;
		ids.add(block.id);
	}
	return true;
}
function isPostDocument(value) {
	if (!isRecord(value)) return false;
	if (value.version !== 5) return false;
	if (!Array.isArray(value.blocks)) return false;
	if (!value.blocks.every(isPostBlock)) return false;
	return hasUniqueBlockIds(value.blocks);
}
function isLegacyPostDocumentV1(value) {
	if (!isRecord(value)) return false;
	if (value.version !== 1) return false;
	if (!Array.isArray(value.blocks) || value.blocks.length !== 1) return false;
	const block = value.blocks[0];
	if (!isRecord(block)) return false;
	return block.type === "paragraph" && typeof block.text === "string";
}
function isLegacyPostDocumentV2(value) {
	if (!isRecord(value)) return false;
	if (value.version !== 2) return false;
	if (!Array.isArray(value.blocks) || value.blocks.length !== 1) return false;
	const block = value.blocks[0];
	return isRecord(block) && block.type === "paragraph" && typeof block.id === "string" && block.id.length > 0 && typeof block.text === "string";
}
function migrateLegacyPostDocumentV1(document) {
	const legacyBlock = document.blocks[0];
	return {
		version: 5,
		blocks: [{
			type: "paragraph",
			id: typeof legacyBlock.id === "string" && legacyBlock.id.length > 0 ? legacyBlock.id : randomUUID(),
			segments: textToSegments(legacyBlock.text)
		}]
	};
}
function migrateLegacyPostDocumentV2(document) {
	const block = document.blocks[0];
	return {
		version: 5,
		blocks: [{
			type: "paragraph",
			id: block.id,
			segments: textToSegments(block.text)
		}]
	};
}
function isLegacyPostDocumentV3(value) {
	if (!isRecord(value) || value.version !== 3 || !Array.isArray(value.blocks)) return false;
	return value.blocks.every((block) => isRecord(block) && (block.type === "paragraph" || block.type === "heading") && typeof block.id === "string" && block.id.length > 0 && typeof block.text === "string");
}
function isLegacyPostDocumentV4(value) {
	if (!isRecord(value) || value.version !== 4 || !Array.isArray(value.blocks)) return false;
	return value.blocks.every((block) => {
		if (!isRecord(block) || typeof block.id !== "string" || block.id.length === 0) return false;
		switch (block.type) {
			case "paragraph":
			case "quote":
			case "code": return typeof block.text === "string";
			case "heading": return typeof block.text === "string" && typeof block.level === "number";
			case "list":
			case "ordered-list": return Array.isArray(block.items) && block.items.every((item) => typeof item === "string");
			case "task-list": return Array.isArray(block.items) && block.items.every((item) => isRecord(item) && typeof item.text === "string" && typeof item.checked === "boolean");
			case "divider": return true;
			default: return false;
		}
	});
}
function migrateLegacyPostDocumentV4(document) {
	return {
		version: 5,
		blocks: document.blocks.map((block) => {
			switch (block.type) {
				case "paragraph":
				case "quote": return {
					type: block.type,
					id: block.id,
					segments: textToSegments(block.text)
				};
				case "heading": return {
					type: "heading",
					id: block.id,
					level: isHeadingLevel(block.level) ? block.level : 2,
					segments: textToSegments(block.text)
				};
				case "list":
				case "ordered-list": return {
					type: block.type,
					id: block.id,
					items: block.items.map(textToSegments)
				};
				case "task-list": return {
					type: "task-list",
					id: block.id,
					items: block.items.map((item) => ({
						text: textToSegments(item.text),
						checked: item.checked
					}))
				};
				case "code": return {
					type: "code",
					id: block.id,
					text: block.text
				};
				case "divider": return {
					type: "divider",
					id: block.id
				};
			}
		})
	};
}
var SEGMENT_KEYS = /* @__PURE__ */ new Set([
	"text",
	"bold",
	"italic",
	"strike",
	"code",
	"link",
	"color",
	"background"
]);
function sanitizeSegmentValue(value) {
	const cleaned = {};
	for (const [key, entry] of Object.entries(value)) {
		if (key === "link" && !isSafeLinkUrl(entry)) continue;
		if ((key === "color" || key === "background") && !isSafeCssColor(entry)) continue;
		cleaned[key] = entry;
	}
	return cleaned;
}
function sanitizeStoredValue(value) {
	if (Array.isArray(value)) return value.map(sanitizeStoredValue);
	if (!isRecord(value)) return value;
	if (typeof value.text === "string" && Object.keys(value).every((key) => SEGMENT_KEYS.has(key))) return sanitizeSegmentValue(value);
	return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, sanitizeStoredValue(entry)]));
}
function migratePostDocument(value) {
	const sanitized = sanitizeStoredValue(value);
	if (isPostDocument(sanitized)) return sanitized;
	if (isLegacyPostDocumentV4(value)) return migrateLegacyPostDocumentV4(value);
	if (isLegacyPostDocumentV3(value)) return {
		version: 5,
		blocks: value.blocks.map((block) => block.type === "heading" ? {
			type: "heading",
			id: block.id,
			level: 2,
			segments: textToSegments(block.text)
		} : {
			type: "paragraph",
			id: block.id,
			segments: textToSegments(block.text)
		})
	};
	if (isLegacyPostDocumentV2(value)) return migrateLegacyPostDocumentV2(value);
	if (isLegacyPostDocumentV1(value)) return migrateLegacyPostDocumentV1(value);
	return null;
}
function resolveDataDir() {
	const configured = process.env.BLOG_DATA_DIR?.trim();
	if (configured) return resolve(configured);
	const xdgDataHome = process.env.XDG_DATA_HOME?.trim() || join(homedir(), ".local", "share");
	return join(xdgDataHome, "ai-content-writer-svelte");
}
function getDb() {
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
	K.object(schemaVersionRow, "SQLite schema version query must return a row");
	const schemaVersion = Number(schemaVersionRow.user_version);
	K.integer(schemaVersion, "SQLite schema version must be an integer");
	K.includes([
		0,
		1,
		2,
		3,
		4,
		5
	], schemaVersion, "Unsupported database schema version");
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
function listPosts() {
	return getDb().prepare(`
    SELECT id, title, status, created_at, updated_at
    FROM posts
    ORDER BY updated_at DESC, id DESC
  `).all();
}
function getPostById(id) {
	return getDb().prepare(`
    SELECT id, title, status, created_at, updated_at
    FROM posts
    WHERE id = ?
  `).get(id) ?? null;
}
function updatePostMetadata(postId, values) {
	const result = getDb().prepare(`
    UPDATE posts
    SET title = ?, status = ?, created_at = ?,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND (title <> ? OR status <> ? OR created_at <> ?)
  `).run(values.title, values.status, values.createdAt, postId, values.title, values.status, values.createdAt);
	return Number(result.changes) === 1;
}
function setPostStatus(postId, status) {
	const result = getDb().prepare(`
    UPDATE posts SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND status <> ?
  `).run(status, postId, status);
	return Number(result.changes) === 1;
}
function deletePosts(postIds) {
	K.all(postIds, (postId) => Number.isSafeInteger(postId) && postId > 0, "Article ids must be positive safe integers");
	if (postIds.length === 0) return 0;
	const database = getDb();
	const placeholders = postIds.map(() => "?").join(",");
	const result = database.prepare(`DELETE FROM posts WHERE id IN (${placeholders})`).run(...postIds);
	return Number(result.changes);
}
function createDraft(title) {
	const database = getDb();
	database.exec("BEGIN IMMEDIATE;");
	try {
		const result = database.prepare(`
      INSERT INTO posts (title, status)
      VALUES (?, 'Draft')
    `).run(title);
		const postId = Number(result.lastInsertRowid);
		K.withinRange(postId, 1, Number.MAX_SAFE_INTEGER, "Inserted post id must be a safe positive integer");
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
function getPostDocument(postId) {
	const database = getDb();
	const row = database.prepare(`
      SELECT post_id, version, document_json
      FROM post_documents
      WHERE post_id = ?
    `).get(postId);
	if (!row) return null;
	let parsed;
	try {
		parsed = JSON.parse(row.document_json);
	} catch {
		return null;
	}
	if (isPostDocument(parsed)) return {
		postId: row.post_id,
		version: row.version,
		document: parsed
	};
	const migrated = migratePostDocument(parsed);
	if (!migrated) return null;
	const migratedJson = JSON.stringify(migrated);
	database.exec("BEGIN IMMEDIATE;");
	try {
		const result = database.prepare(`
        UPDATE post_documents
        SET document_json = ?
        WHERE post_id = ? AND version = ? AND document_json = ?
      `).run(migratedJson, postId, row.version, row.document_json);
		if (Number(result.changes) === 1) {
			database.exec("COMMIT;");
			return {
				postId: row.post_id,
				version: row.version,
				document: migrated
			};
		}
		database.exec("ROLLBACK;");
	} catch (error) {
		database.exec("ROLLBACK;");
		throw error;
	}
	const refreshed = database.prepare(`
      SELECT post_id, version, document_json
      FROM post_documents
      WHERE post_id = ?
    `).get(postId);
	if (!refreshed) return null;
	try {
		const refreshedParsed = JSON.parse(refreshed.document_json);
		if (!isPostDocument(refreshedParsed)) return null;
		return {
			postId: refreshed.post_id,
			version: refreshed.version,
			document: refreshedParsed
		};
	} catch {
		return null;
	}
}
function noteFromRow(row) {
	return {
		id: row.id,
		postId: row.post_id,
		blockId: row.block_id,
		text: row.text,
		createdAt: row.created_at,
		updatedAt: row.updated_at
	};
}
function listPostNotes(postId) {
	return getDb().prepare(`SELECT id, post_id, block_id, text, created_at, updated_at
       FROM notes WHERE post_id = ? ORDER BY created_at, id`).all(postId).map(noteFromRow);
}
function getPostNote(postId, blockId) {
	const row = getDb().prepare(`SELECT id, post_id, block_id, text, created_at, updated_at
       FROM notes WHERE post_id = ? AND block_id = ?`).get(postId, blockId);
	return row ? noteFromRow(row) : null;
}
function savePostNote(postId, blockId, text) {
	K.notEmpty(blockId, "Note block id must not be empty");
	K.notEmpty(text.trim(), "Note text must not be empty");
	const database = getDb();
	const id = randomUUID();
	database.prepare(`INSERT INTO notes (id, post_id, block_id, text)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(post_id, block_id) DO UPDATE SET
         text = excluded.text,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`).run(id, postId, blockId, text.trim());
	const note = getPostNote(postId, blockId);
	K.notNil(note, "Saved note must be readable");
	return note;
}
function deletePostNote(postId, blockId) {
	const result = getDb().prepare("DELETE FROM notes WHERE post_id = ? AND block_id = ?").run(postId, blockId);
	return Number(result.changes) === 1;
}
function isValidPostDocument(value) {
	return isPostDocument(value);
}
function savePostDocument(postId, expectedVersion, document) {
	if (!isPostDocument(document)) return null;
	const database = getDb();
	database.exec("BEGIN IMMEDIATE;");
	try {
		const current = database.prepare(`
        SELECT post_id, version
        FROM post_documents
        WHERE post_id = ?
      `).get(postId);
		if (!current || current.version !== expectedVersion) {
			database.exec("ROLLBACK;");
			return null;
		}
		const nextVersion = expectedVersion + 1;
		const updated = database.prepare(`
        UPDATE post_documents
        SET version = ?, document_json = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE post_id = ? AND version = ?
      `).run(nextVersion, JSON.stringify(document), postId, expectedVersion);
		if (Number(updated.changes) !== 1) {
			database.exec("ROLLBACK;");
			return null;
		}
		const blockIds = document.blocks.map((block) => block.id);
		if (blockIds.length === 0) database.prepare("DELETE FROM notes WHERE post_id = ?").run(postId);
		else {
			const placeholders = blockIds.map(() => "?").join(",");
			database.prepare(`DELETE FROM notes WHERE post_id = ? AND block_id NOT IN (${placeholders})`).run(postId, ...blockIds);
		}
		database.prepare(`
        UPDATE posts
        SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE id = ?
      `).run(postId);
		database.exec("COMMIT;");
		return {
			postId,
			version: nextVersion,
			document
		};
	} catch (error) {
		database.exec("ROLLBACK;");
		throw error;
	}
}
function parseStoredJson(value, label) {
	try {
		return JSON.parse(value);
	} catch (cause) {
		throw new Error(`Corrupt ${label} JSON in database`, { cause });
	}
}
function parseStoredArgs(value, label) {
	const parsed = parseStoredJson(value, label);
	K.array(parsed, `${label} must be a JSON array`);
	K.all(parsed, (item) => typeof item === "string", `${label} must contain strings`);
	return parsed;
}
function parseStoredEnv(value, label) {
	const parsed = parseStoredJson(value, label);
	K.object(parsed, `${label} must be a JSON object`);
	const entries = Object.entries(parsed);
	K.all(entries, (entry) => typeof entry[1] === "string", `${label} values must be strings`);
	return Object.fromEntries(entries);
}
function mapClient(row) {
	return {
		id: row.id,
		name: row.name,
		note: row.note,
		active: row.active === 1
	};
}
function mapRoute(row) {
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
		env: parseStoredEnv(row.env_json, "route env")
	};
}
function listAiClients() {
	return getDb().prepare("SELECT * FROM ai_clients ORDER BY name, id").all().map(mapClient);
}
function saveAiClient(input, id = randomUUID()) {
	const database = getDb();
	database.prepare(`INSERT INTO ai_clients (id, name, note, active)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name=excluded.name, note=excluded.note, active=excluded.active,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`).run(id, input.name, input.note, input.active ? 1 : 0);
	const row = database.prepare("SELECT * FROM ai_clients WHERE id = ?").get(id);
	if (!row) throw new Error("Saved ACP client could not be read back");
	return mapClient(row);
}
function deleteAiClient(id) {
	const result = getDb().prepare("DELETE FROM ai_clients WHERE id = ?").run(id);
	return Number(result.changes) === 1;
}
function listAiRoutes() {
	return getDb().prepare("SELECT * FROM ai_routes ORDER BY name, id").all().map(mapRoute);
}
function saveAiRoute(input, id = randomUUID()) {
	const database = getDb();
	database.exec("BEGIN IMMEDIATE;");
	try {
		if (input.isDefault) database.prepare("UPDATE ai_routes SET is_default = 0 WHERE is_default = 1").run();
		database.prepare(`INSERT INTO ai_routes
      (id, client_id, name, command, args_json, model, capability, active, is_default, env_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET client_id=excluded.client_id, name=excluded.name,
      command=excluded.command, args_json=excluded.args_json, model=excluded.model,
      capability=excluded.capability, active=excluded.active, is_default=excluded.is_default,
      env_json=excluded.env_json, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`).run(id, input.clientId, input.name, input.command, JSON.stringify(input.args), input.model, input.capability, input.active ? 1 : 0, input.isDefault ? 1 : 0, JSON.stringify(input.env));
		const row = database.prepare("SELECT * FROM ai_routes WHERE id = ?").get(id);
		if (!row) throw new Error("Saved ACP route could not be read back");
		database.exec("COMMIT;");
		return mapRoute(row);
	} catch (error) {
		database.exec("ROLLBACK;");
		throw error;
	}
}
function deleteAiRoute(id) {
	const result = getDb().prepare("DELETE FROM ai_routes WHERE id = ?").run(id);
	return Number(result.changes) === 1;
}
function removalImpactForRoutes(routeIds) {
	if (routeIds.length === 0) return {
		routeIds: [],
		articles: [],
		globalRoute: false
	};
	const placeholders = routeIds.map(() => "?").join(",");
	const articles = getDb().prepare(`SELECT p.id, p.title FROM post_ai_settings s JOIN posts p ON p.id = s.post_id
       WHERE s.route_id IN (${placeholders}) ORDER BY p.id`).all(...routeIds);
	const globalRouteId = getGlobalAiSettings().routeId;
	return {
		routeIds,
		articles,
		globalRoute: globalRouteId !== null && routeIds.includes(globalRouteId)
	};
}
function listPostRouteIds() {
	return getDb().prepare("SELECT route_id FROM post_ai_settings ORDER BY post_id").all().map((row) => row.route_id);
}
function getRouteRemovalImpact(routeId) {
	if (!listAiRoutes().some((route) => route.id === routeId)) return null;
	return removalImpactForRoutes([routeId]);
}
function getClientRemovalImpact(clientId) {
	if (!listAiClients().some((client) => client.id === clientId)) return null;
	return removalImpactForRoutes(listAiRoutes().filter((route) => route.clientId === clientId).map((route) => route.id));
}
function getGlobalAiSettings() {
	const row = getDb().prepare("SELECT tone, guidelines, route_id, model, thinking, mode FROM global_ai_settings WHERE id = 1").get();
	if (!row) throw new Error("Global AI settings row is missing");
	return {
		tone: row.tone,
		guidelines: row.guidelines,
		routeId: row.route_id,
		model: row.model,
		thinking: row.thinking,
		mode: row.mode
	};
}
function saveGlobalAiSettings(input) {
	getDb().prepare(`UPDATE global_ai_settings SET tone=?, guidelines=?, route_id=?, model=?, thinking=?, mode=?,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id=1`).run(input.tone, input.guidelines, input.routeId, input.model, input.thinking, input.mode);
	return getGlobalAiSettings();
}
function getPostAiSettings(postId) {
	const row = getDb().prepare("SELECT override_enabled, route_id, model, thinking, mode, tone_override, tone, guidelines FROM post_ai_settings WHERE post_id = ?").get(postId);
	if (!row) return {
		override: false,
		routeId: null,
		model: "",
		thinking: "",
		mode: "",
		toneOverride: false,
		tone: "",
		guidelines: ""
	};
	return {
		override: row.override_enabled === 1,
		routeId: row.route_id,
		model: row.model,
		thinking: row.thinking,
		mode: row.mode,
		toneOverride: row.tone_override === 1,
		tone: row.tone,
		guidelines: row.guidelines
	};
}
function savePostAiSettings(postId, input) {
	getDb().prepare(`INSERT INTO post_ai_settings (post_id, override_enabled, route_id, model, thinking, mode, tone_override, tone, guidelines)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(post_id) DO UPDATE SET override_enabled=excluded.override_enabled,
    route_id=excluded.route_id, model=excluded.model, thinking=excluded.thinking, mode=excluded.mode,
    tone_override=excluded.tone_override, tone=excluded.tone, guidelines=excluded.guidelines,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`).run(postId, input.override ? 1 : 0, input.routeId, input.model, input.thinking, input.mode, input.toneOverride ? 1 : 0, input.tone, input.guidelines);
	return getPostAiSettings(postId);
}
export { savePostAiSettings as C, updatePostMetadata as D, setPostStatus as E, saveGlobalAiSettings as S, savePostNote as T, listPostRouteIds as _, deletePosts as a, saveAiClient as b, getPostAiSettings as c, getPostNote as d, getRouteRemovalImpact as f, listPostNotes as g, listAiRoutes as h, deletePostNote as i, getPostById as l, listAiClients as m, deleteAiClient as n, getClientRemovalImpact as o, isValidPostDocument as p, deleteAiRoute as r, getGlobalAiSettings as s, createDraft as t, getPostDocument as u, listPosts as v, savePostDocument as w, saveAiRoute as x, postBlockText as y };

//# sourceMappingURL=db.js.map