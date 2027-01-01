import { i as json, t as error } from "../../../../../chunks/exports.js";
import { C as savePostAiSettings, c as getPostAiSettings, h as listAiRoutes, l as getPostById } from "../../../../../chunks/db.js";
import { i as validatePostSettings } from "../../../../../chunks/ai-settings-validation.js";
import { n as rejectInvalidSettingsInput, t as readJsonBody } from "../../../../../chunks/settings-api.js";
// src/routes/posts/[postId=integer]/ai-settings/+server.ts
var GET = ({ params }) => {
	const postId = params.postId;
	if (!getPostById(postId)) error(404, "Article not found");
	return json(getPostAiSettings(postId));
};
var PUT = async ({ params, request }) => {
	const postId = params.postId;
	if (!getPostById(postId)) error(404, "Article not found");
	const body = await readJsonBody(request);
	return rejectInvalidSettingsInput(() => {
		const settings = validatePostSettings(body);
		if (settings.routeId && !listAiRoutes().some((route) => route.id === settings.routeId)) return json({ error: "Selected route does not exist" }, { status: 400 });
		return json(savePostAiSettings(postId, settings));
	});
};
export { GET, PUT };

//# sourceMappingURL=_server.ts.js.map