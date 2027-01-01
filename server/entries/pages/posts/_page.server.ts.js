import { t as K } from "../../../chunks/dist.js";
import { u as getPostDocument, v as listPosts, y as postBlockText } from "../../../chunks/db.js";
// src/routes/posts/+page.server.ts
function load() {
	return { posts: listPosts().map((post) => {
		const saved = getPostDocument(post.id);
		K.notNil(saved, `Article ${post.id} must have a saved document`);
		const wordCount = saved.document.blocks.map(postBlockText).join(" ").trim().split(/\s+/u).filter((word) => word.length > 0).length;
		return {
			...post,
			wordCount
		};
	}) };
}
export { load };

//# sourceMappingURL=_page.server.ts.js.map