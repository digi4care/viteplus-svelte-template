import { error, json } from "@sveltejs/kit";
import {
  isValidPostDocument,
  savePostDocument,
  updatePostMetadata,
  deletePosts,
  getPostById,
  type PostDocument,
  type PostStatus,
} from "#lib/server/db";
import type { RequestHandler } from "./$types";

const statuses: PostStatus[] = ["Draft", "In review", "Ready"];

export const PATCH: RequestHandler = async ({ params, request }) => {
  const postId = Number(params.postId);
  if (!Number.isSafeInteger(postId) || postId < 1) error(400, "Invalid post id");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    error(400, "Invalid JSON body");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body))
    error(400, "Invalid request body");
  const value = body as { title?: unknown; status?: unknown; date?: unknown };
  if (typeof value.title !== "string" || !value.title.trim()) error(400, "Title is required");
  if (typeof value.status !== "string" || !statuses.includes(value.status as PostStatus))
    error(400, "Invalid status");
  if (
    typeof value.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/u.test(value.date) ||
    Number.isNaN(Date.parse(`${value.date}T00:00:00Z`)) ||
    new Date(`${value.date}T00:00:00Z`).toISOString().slice(0, 10) !== value.date
  )
    error(400, "Invalid date");
  if (!getPostById(postId)) error(404, "Post not found");
  updatePostMetadata(postId, {
    title: value.title.trim(),
    status: value.status as PostStatus,
    createdAt: `${value.date}T00:00:00.000Z`,
  });
  return json({ ok: true });
};

export const DELETE: RequestHandler = ({ params }) => {
  const postId = Number(params.postId);
  if (!Number.isSafeInteger(postId) || postId < 1) error(400, "Invalid post id");
  if (deletePosts([postId]) !== 1) error(404, "Post not found");
  return json({ ok: true });
};

export const POST: RequestHandler = async ({ params, request }) => {
  const postId = Number(params.postId);
  if (!Number.isSafeInteger(postId) || postId < 1) {
    error(400, "Invalid post id");
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    error(400, "Invalid JSON body");
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    error(400, "Invalid request body");
  }

  const body = payload as { version?: unknown; document?: unknown };
  if (
    typeof body.version !== "number" ||
    !Number.isInteger(body.version) ||
    !Number.isSafeInteger(body.version) ||
    body.version < 1
  ) {
    error(400, "Invalid version");
  }

  if (!isValidPostDocument(body.document)) {
    error(400, "Invalid document");
  }

  const saved = savePostDocument(postId, body.version, body.document as PostDocument);
  if (!saved) {
    error(409, "Document version conflict");
  }

  return json({
    version: saved.version,
    document: saved.document,
  });
};
