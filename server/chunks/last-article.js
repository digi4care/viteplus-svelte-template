import { t as K } from "./dist.js";
// src/lib/last-article.ts
var LAST_ARTICLE_STORAGE_KEY = "draftroom.lastArticleId";
/**
* Resolves the Editor navigation target from a stored last-article id.
* Only a positive safe-integer id stored as a plain decimal string
* (no sign, whitespace, or decimal point) opens that article; every
* other value falls back to a new draft.
*/
function resolveEditorHref(stored) {
	if (stored === null || !/^[1-9][0-9]*$/u.test(stored)) return "/posts/new";
	const postId = Number(stored);
	if (!Number.isSafeInteger(postId)) return "/posts/new";
	return `/posts/${postId}`;
}
function readStoredLastArticleId() {
	if (typeof window === "undefined") return null;
	try {
		return window.localStorage.getItem(LAST_ARTICLE_STORAGE_KEY);
	} catch {
		return null;
	}
}
function rememberLastArticleId(postId) {
	K.integer(postId, "Last article id must be an integer");
	K.greater(postId, 0, "Last article id must be positive");
	try {
		window.localStorage.setItem(LAST_ARTICLE_STORAGE_KEY, String(postId));
	} catch {}
}
export { rememberLastArticleId as n, resolveEditorHref as r, readStoredLastArticleId as t };

//# sourceMappingURL=last-article.js.map