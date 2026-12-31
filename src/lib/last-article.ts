import { assert } from "assertcheck";

export const LAST_ARTICLE_STORAGE_KEY = "draftroom.lastArticleId";

/**
 * Resolves the Editor navigation target from a stored last-article id.
 * Only a positive safe-integer id stored as a plain decimal string
 * (no sign, whitespace, or decimal point) opens that article; every
 * other value falls back to a new draft.
 */
export function resolveEditorHref(stored: string | null): string {
  if (stored === null || !/^[1-9][0-9]*$/u.test(stored)) return "/posts/new";
  const postId = Number(stored);
  if (!Number.isSafeInteger(postId)) return "/posts/new";
  return `/posts/${postId}`;
}

export function readStoredLastArticleId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(LAST_ARTICLE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function rememberLastArticleId(postId: number): void {
  assert.integer(postId, "Last article id must be an integer");
  assert.greater(postId, 0, "Last article id must be positive");
  try {
    window.localStorage.setItem(LAST_ARTICLE_STORAGE_KEY, String(postId));
  } catch {
    // Storage unavailable (e.g. private mode): navigation falls back to a new draft.
  }
}
