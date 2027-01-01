import { i as json } from "../../../../chunks/exports.js";
import { S as saveGlobalAiSettings, h as listAiRoutes, s as getGlobalAiSettings } from "../../../../chunks/db.js";
import { r as validateGlobalSettings } from "../../../../chunks/ai-settings-validation.js";
import { n as rejectInvalidSettingsInput, t as readJsonBody } from "../../../../chunks/settings-api.js";
// src/routes/api/ai-settings/+server.ts
var GET = () => json(getGlobalAiSettings());
var PUT = async ({ request }) => {
	const body = await readJsonBody(request);
	return rejectInvalidSettingsInput(() => {
		const settings = validateGlobalSettings(body);
		if (settings.routeId && !listAiRoutes().some((route) => route.id === settings.routeId)) return json({ error: "Selected route does not exist" }, { status: 400 });
		return json(saveGlobalAiSettings(settings));
	});
};
export { GET, PUT };

//# sourceMappingURL=_server.ts.js.map