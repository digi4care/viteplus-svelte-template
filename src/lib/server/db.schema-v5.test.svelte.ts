import { test, expect } from "vite-plus/test";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  createDraft,
  getPostDocument,
  isValidPostDocument,
  savePostDocument,
} from "#lib/server/db";
import type { PostBlock, PostDocument } from "#lib/server/db";

function useDatabase(): number {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "block-v5-"));
  process.env.BLOG_DATA_DIR = dataDir;
  return createDraft("Block model v5");
}

test("v4 documents migrate to v5 without changing ids or text", () => {
  const postId = useDatabase();
  const current = getPostDocument(postId);
  expect(current).not.toBeNull();
  if (!current) throw new Error("New post document was not created");
  const database = new DatabaseSync(path.join(process.env.BLOG_DATA_DIR ?? "", "blog.db"));
  const before = database
    .prepare("SELECT version, updated_at FROM post_documents WHERE post_id = ?")
    .get(postId) as { version: number; updated_at: string };
  const old = {
    version: 4,
    blocks: [
      { type: "paragraph", id: "paragraph-v4", text: "same paragraph" },
      { type: "heading", id: "heading-v4", level: 3, text: "same heading" },
      { type: "list", id: "list-v4", items: ["first", "second"] },
      {
        type: "task-list",
        id: "tasks-v4",
        items: [{ text: "done", checked: true }],
      },
    ],
  };
  database
    .prepare("UPDATE post_documents SET document_json = ? WHERE post_id = ?")
    .run(JSON.stringify(old), postId);
  database.close();

  const migrated = getPostDocument(postId);
  expect(migrated?.document).toEqual({
    version: 5,
    blocks: [
      { type: "paragraph", id: "paragraph-v4", segments: [{ text: "same paragraph" }] },
      { type: "heading", id: "heading-v4", level: 3, segments: [{ text: "same heading" }] },
      {
        type: "list",
        id: "list-v4",
        items: [[{ text: "first" }], [{ text: "second" }]],
      },
      {
        type: "task-list",
        id: "tasks-v4",
        items: [{ text: [{ text: "done" }], checked: true }],
      },
    ],
  });
  const after = new DatabaseSync(path.join(process.env.BLOG_DATA_DIR ?? "", "blog.db"));
  expect(
    after.prepare("SELECT version, updated_at FROM post_documents WHERE post_id = ?").get(postId),
  ).toEqual(before);
  expect(after.prepare("PRAGMA user_version").get()).toEqual({ user_version: 5 });
  after.close();
});

test("every block type round-trips through document persistence", () => {
  const postId = useDatabase();
  const blocks: PostBlock[] = [
    { type: "paragraph", id: "p", segments: [{ text: "paragraph" }] },
    { type: "heading", id: "h", level: 6, segments: [{ text: "heading" }] },
    { type: "quote", id: "q", segments: [{ text: "quoted" }] },
    { type: "list", id: "ul", items: [[{ text: "first" }], [{ text: "second" }]] },
    { type: "ordered-list", id: "ol", items: [[{ text: "one" }], [{ text: "two" }]] },
    {
      type: "task-list",
      id: "tasks",
      items: [
        { text: [{ text: "done" }], checked: true },
        { text: [{ text: "todo" }], checked: false },
      ],
    },
    { type: "code", id: "code", text: "const x = 1" },
    { type: "table", id: "table", header: [[{ text: "A" }]], rows: [[[{ text: "1" }]]] },
    { type: "image", id: "image", alt: "Alt text", url: "https://example.com/img.png" },
    { type: "divider", id: "hr" },
  ];
  const document: PostDocument = { version: 5, blocks };
  const current = getPostDocument(postId);
  expect(current).not.toBeNull();
  if (!current) throw new Error("Document unavailable for round-trip test");
  const saved = savePostDocument(postId, current.version, document);
  expect(saved?.document).toEqual(document);
  expect(getPostDocument(postId)?.document).toEqual(document);
});

test("v5 validation rejects unknown block types and heading levels outside 1 through 6", () => {
  const base = { version: 5, blocks: [{ type: "paragraph", id: "p", segments: [{ text: "ok" }] }] };
  expect(isValidPostDocument(base)).toBe(true);
  expect(isValidPostDocument({ version: 5, blocks: [{ type: "image", id: "i" }] })).toBe(false);
  expect(
    isValidPostDocument({
      version: 5,
      blocks: [{ type: "heading", id: "h", level: 7, segments: [{ text: "no" }] }],
    }),
  ).toBe(false);
  expect(isValidPostDocument({ version: 4, blocks: [] })).toBe(false);
});

test("v5 validation rejects unsafe segment links and colours", () => {
  expect(
    isValidPostDocument({
      version: 5,
      blocks: [
        { type: "paragraph", id: "p", segments: [{ text: "click", link: "javascript:alert(1)" }] },
      ],
    }),
  ).toBe(false);
  expect(
    isValidPostDocument({
      version: 5,
      blocks: [
        { type: "paragraph", id: "p", segments: [{ text: "x", color: "red; background: url(x)" }] },
      ],
    }),
  ).toBe(false);
  expect(
    isValidPostDocument({
      version: 5,
      blocks: [
        {
          type: "paragraph",
          id: "p",
          segments: [{ text: "ok", link: "https://example.com", color: "#b91c1c" }],
        },
      ],
    }),
  ).toBe(true);
});

test("stored unsafe v5 segments are sanitized on load", async () => {
  const { vi } = await import("vite-plus/test");
  vi.resetModules();
  const freshDb = await import("#lib/server/db");
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "block-v5-sanitize-"));
  process.env.BLOG_DATA_DIR = dataDir;
  const postId = freshDb.createDraft("Block model v5 sanitize");
  const database = new DatabaseSync(path.join(dataDir, "blog.db"));
  database.prepare("UPDATE post_documents SET document_json = ? WHERE post_id = ?").run(
    JSON.stringify({
      version: 5,
      blocks: [
        {
          type: "paragraph",
          id: "unsafe",
          segments: [{ text: "click", link: "javascript:alert(1)", color: "red; x: y" }],
        },
      ],
    }),
    postId,
  );
  database.close();
  expect(freshDb.getPostDocument(postId)?.document.blocks).toEqual([
    { type: "paragraph", id: "unsafe", segments: [{ text: "click" }] },
  ]);
});
