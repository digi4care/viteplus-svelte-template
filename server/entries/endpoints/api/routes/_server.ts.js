import { i as json } from "../../../../chunks/exports.js";
import { h as listAiRoutes, m as listAiClients, x as saveAiRoute } from "../../../../chunks/db.js";
import { o as validateRouteInput } from "../../../../chunks/ai-settings-validation.js";
import { c as loadLifecycleSnapshot, n as rejectInvalidSettingsInput, r as rejectLifecycleErrors, s as assertRouteSaveAllowed, t as readJsonBody } from "../../../../chunks/settings-api.js";
// src/routes/api/routes/+server.ts
var GET = () => json({ routes: listAiRoutes() });
var POST = async ({ request }) => {
	const body = await readJsonBody(request);
	return rejectLifecycleErrors(() => rejectInvalidSettingsInput(() => {
		const route = validateRouteInput(body);
		if (!listAiClients().some((client) => client.id === route.clientId)) return json({ error: "Route client does not exist" }, { status: 400 });
		assertRouteSaveAllowed(loadLifecycleSnapshot(), {
			id: null,
			clientId: route.clientId,
			active: route.active,
			isDefault: route.isDefault
		});
		return json(saveAiRoute(route), { status: 201 });
	}));
};
export { GET, POST };

//# sourceMappingURL=_server.ts.js.map