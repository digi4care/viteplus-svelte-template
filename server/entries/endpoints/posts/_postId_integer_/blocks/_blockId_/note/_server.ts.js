import { i as json, t as error } from "../../../../../../../chunks/exports.js";
import { T as savePostNote, d as getPostNote, i as deletePostNote, u as getPostDocument } from "../../../../../../../chunks/db.js";
// src/routes/posts/[postId=integer]/blocks/[blockId]/note/+server.ts
function parseRoute(params) {
	const postId = params.postId;
	if (!Number.isSafeInteger(postId) || postId < 1) error(400, "Invalid post id");
	if (params.blockId.trim().length === 0) error(400, "Invalid block id");
	return {
		postId,
		blockId: params.blockId
	};
}
function requireBlock(postId, blockId) {
	const document = getPostDocument(postId);
	if (!document) error(404, "Post not found");
	if (!document.document.blocks.some((block) => block.id === blockId)) error(404, "Block not found");
}
var GET = ({ params }) => {
	const { postId, blockId } = parseRoute(params);
	requireBlock(postId, blockId);
	return json({ note: getPostNote(postId, blockId) });
};
var PUT = async ({ params, request }) => {
	const { postId, blockId } = parseRoute(params);
	requireBlock(postId, blockId);
	let body;
	try {
		body = await request.json();
	} catch {
		error(400, "Request body must contain valid JSON");
	}
	if (typeof body !== "object" || body === null || Array.isArray(body)) error(400, "Invalid request body");
	const text = body.text;
	if (typeof text !== "string" || text.trim().length === 0) error(400, "Note text is required");
	if (text.length > 1e4) error(400, "Note text must be 10,000 characters or fewer");
	return json({ note: savePostNote(postId, blockId, text) });
};
var DELETE = ({ params }) => {
	const { postId, blockId } = parseRoute(params);
	requireBlock(postId, blockId);
	if (!deletePostNote(postId, blockId)) error(404, "Note not found");
	return json({ ok: true });
};
export { DELETE, GET, PUT };

//# sourceMappingURL=_server.ts.js.map