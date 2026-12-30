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
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "block-v4-"));
  process.env.BLOG_DATA_DIR = dataDir;
  return createDraft("Block model v4");
}

test("v3 documents migrate to v4 without changing paragraph/heading ids or text", () => {
  const postId = useDatabase();
  const current = getPostDocument(postId);
  expect(current).not.toBeNull();
  if (!current) throw new Error("New post document was not created");
  const database = new DatabaseSync(path.join(process.env.BLOG_DATA_DIR ?? "", "blog.db"));
  const before = database
    .prepare("SELECT version, updated_at FROM post_documents WHERE post_id = ?")
    .get(postId) as { version: number; updated_at: string };
  const old = {
    version: 3,
    blocks: [
      { type: "paragraph", id: "paragraph-v3", text: "same paragraph" },
      { type: "heading", id: "heading-v3", text: "same heading" },
    ],
  };
  database
    .prepare("UPDATE post_documents SET document_json = ? WHERE post_id = ?")
    .run(JSON.stringify(old), postId);
  database.close();

  const migrated = getPostDocument(postId);
  expect(migrated?.document).toEqual({
    version: 4,
    blocks: [
      { type: "paragraph", id: "paragraph-v3", text: "same paragraph" },
      { type: "heading", id: "heading-v3", level: 2, text: "same heading" },
    ],
  });
  const after = new DatabaseSync(path.join(process.env.BLOG_DATA_DIR ?? "", "blog.db"));
  expect(
    after.prepare("SELECT version, updated_at FROM post_documents WHERE post_id = ?").get(postId),
  ).toEqual(before);
  expect(after.prepare("PRAGMA user_version").get()).toEqual({ user_version: 5 });
  after.close();
});

test("every core block type round-trips through document persistence", () => {
  const postId = useDatabase();
  const blocks: PostBlock[] = [
    { type: "paragraph", id: "p", text: "paragraph" },
    { type: "heading", id: "h", level: 6, text: "heading" },
    { type: "quote", id: "q", text: "quoted" },
    { type: "list", id: "ul", items: ["first", "second"] },
    { type: "ordered-list", id: "ol", items: ["one", "two"] },
    {
      type: "task-list",
      id: "tasks",
      items: [
        { text: "done", checked: true },
        { text: "todo", checked: false },
      ],
    },
    { type: "code", id: "code", text: "const x = 1" },
    { type: "divider", id: "hr" },
  ];
  const document: PostDocument = { version: 4, blocks };
  const current = getPostDocument(postId);
  expect(current).not.toBeNull();
  if (!current) throw new Error("Document unavailable for round-trip test");
  const saved = savePostDocument(postId, current.version, document);
  expect(saved?.document).toEqual(document);
  expect(getPostDocument(postId)?.document).toEqual(document);
});

test("v4 validation rejects unknown block types and heading levels outside 1 through 6", () => {
  const base = { version: 4, blocks: [{ type: "paragraph", id: "p", text: "ok" }] };
  expect(isValidPostDocument(base)).toBe(true);
  expect(isValidPostDocument({ version: 4, blocks: [{ type: "image", id: "i" }] })).toBe(false);
  expect(
    isValidPostDocument({
      version: 4,
      blocks: [{ type: "heading", id: "h", level: 7, text: "no" }],
    }),
  ).toBe(false);
});
