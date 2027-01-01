import { error, json } from "@sveltejs/kit";
import { getPostDocument, getPostNote, savePostNote, deletePostNote } from "#lib/server/db";
import type { RequestHandler } from "./$types";

function parseRoute(params: { postId: number; blockId: string }): {
  postId: number;
  blockId: string;
} {
  const postId = params.postId;
  if (!Number.isSafeInteger(postId) || postId < 1) error(400, "Invalid post id");
  if (params.blockId.trim().length === 0) error(400, "Invalid block id");
  return { postId, blockId: params.blockId };
}

function requireBlock(postId: number, blockId: string): void {
  const document = getPostDocument(postId);
  if (!document) error(404, "Post not found");
  if (!document.document.blocks.some((block) => block.id === blockId))
    error(404, "Block not found");
}

export const GET: RequestHandler = ({ params }) => {
  const { postId, blockId } = parseRoute(params);
  requireBlock(postId, blockId);
  return json({ note: getPostNote(postId, blockId) });
};

export const PUT: RequestHandler = async ({ params, request }) => {
  const { postId, blockId } = parseRoute(params);
  requireBlock(postId, blockId);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    error(400, "Request body must contain valid JSON");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    error(400, "Invalid request body");
  }
  const text = (body as { text?: unknown }).text;
  if (typeof text !== "string" || text.trim().length === 0) error(400, "Note text is required");
  if (text.length > 10000) error(400, "Note text must be 10,000 characters or fewer");
  return json({ note: savePostNote(postId, blockId, text) });
};

export const DELETE: RequestHandler = ({ params }) => {
  const { postId, blockId } = parseRoute(params);
  requireBlock(postId, blockId);
  if (!deletePostNote(postId, blockId)) error(404, "Note not found");
  return json({ ok: true });
};
