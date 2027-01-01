import { i as json, t as error } from "../../../../chunks/exports.js";
import { E as setPostStatus, a as deletePosts } from "../../../../chunks/db.js";
// src/routes/posts/actions/+server.ts
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isPostStatus(value) {
	return value === "Draft" || value === "In review" || value === "Ready";
}
var POST = async ({ request }) => {
	let body;
	try {
		body = await request.json();
	} catch {
		error(400, "Invalid JSON body");
	}
	if (!isRecord(body)) error(400, "Invalid request");
	const idsValue = body.ids;
	if (!Array.isArray(idsValue)) error(400, "Invalid article ids");
	const ids = [];
	for (const id of idsValue) {
		if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) error(400, "Invalid article ids");
		ids.push(id);
	}
	if (body.action === "delete") return json({ deleted: deletePosts(ids) });
	if (body.action !== "status" || !isPostStatus(body.status)) error(400, "Invalid article action");
	for (const id of ids) setPostStatus(id, body.status);
	return json({ updated: ids.length });
};
export { POST };

//# sourceMappingURL=_server.ts.js.map