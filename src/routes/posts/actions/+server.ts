import { error, json } from "@sveltejs/kit";
import { deletePosts, setPostStatus, type PostStatus } from "#lib/server/db";
import type { RequestHandler } from "./$types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPostStatus(value: unknown): value is PostStatus {
  return value === "Draft" || value === "In review" || value === "Ready";
}

export const POST: RequestHandler = async ({ request }) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    error(400, "Invalid JSON body");
  }
  if (!isRecord(body)) error(400, "Invalid request");
  const idsValue = body.ids;
  if (!Array.isArray(idsValue)) error(400, "Invalid article ids");
  const ids: number[] = [];
  for (const id of idsValue) {
    if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) {
      error(400, "Invalid article ids");
    }
    ids.push(id);
  }
  if (body.action === "delete") return json({ deleted: deletePosts(ids) });
  if (body.action !== "status" || !isPostStatus(body.status)) error(400, "Invalid article action");
  for (const id of ids) setPostStatus(id, body.status);
  return json({ updated: ids.length });
};
