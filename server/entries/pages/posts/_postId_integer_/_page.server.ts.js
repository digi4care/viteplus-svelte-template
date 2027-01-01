import { t as error } from "../../../../chunks/exports.js";
import { c as getPostAiSettings, g as listPostNotes, h as listAiRoutes, l as getPostById, s as getGlobalAiSettings, u as getPostDocument } from "../../../../chunks/db.js";
// src/routes/posts/[postId=integer]/+page.server.ts
var load = ({ params }) => {
	const post = getPostById(params.postId);
	if (!post) error(404, "Post not found");
	const postDocument = getPostDocument(params.postId);
	if (!postDocument) error(500, "Post document not found");
	return {
		post,
		postDocument,
		notes: listPostNotes(params.postId),
		aiSettings: getPostAiSettings(params.postId),
		globalAiSettings: getGlobalAiSettings(),
		aiRoutes: listAiRoutes()
	};
};
export { load };

//# sourceMappingURL=_page.server.ts.js.map