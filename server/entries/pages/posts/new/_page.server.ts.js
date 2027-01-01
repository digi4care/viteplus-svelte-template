import { a as redirect, n as fail } from "../../../../chunks/exports.js";
import { t as createDraft } from "../../../../chunks/db.js";
// src/routes/posts/new/+page.server.ts
var actions = { default: async ({ request }) => {
	const titleValue = (await request.formData()).get("title");
	const title = typeof titleValue === "string" ? titleValue.trim() : "";
	if (!title) return fail(400, {
		title,
		error: "Title is required."
	});
	let postId;
	try {
		postId = createDraft(title);
	} catch {
		return fail(500, {
			title,
			error: "Could not create draft. Please try again."
		});
	}
	redirect(303, `/posts/${postId}`);
} };
export { actions };

//# sourceMappingURL=_page.server.ts.js.map