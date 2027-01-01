import { t as error } from "./exports.js";
import { t as InvalidSettingsInput } from "./ai-settings-validation.js";
import { _ as listPostRouteIds, h as listAiRoutes, m as listAiClients, s as getGlobalAiSettings } from "./db.js";
import { t as K } from "./dist.js";
// src/lib/server/route-lifecycle.ts
function isEffectivelyActive(snapshot, route) {
	const client = snapshot.clients.find((candidate) => candidate.id === route.clientId);
	return route.active && (client?.active ?? false);
}
function effectivelyActiveCount(snapshot, excludedRouteIds) {
	return snapshot.routes.filter((route) => !excludedRouteIds.has(route.id) && isEffectivelyActive(snapshot, route)).length;
}
function canDeactivateRoute(snapshot, routeId) {
	K.notEmpty(routeId, "Route id must not be empty");
	return effectivelyActiveCount(snapshot, /* @__PURE__ */ new Set([routeId])) >= 1;
}
function canDeactivateClient(snapshot, clientId) {
	K.notEmpty(clientId, "Client id must not be empty");
	return effectivelyActiveCount(snapshot, new Set(snapshot.routes.filter((route) => route.clientId === clientId).map((route) => route.id))) >= 1;
}
function canMakeDefault(snapshot, routeId) {
	K.notEmpty(routeId, "Route id must not be empty");
	const route = snapshot.routes.find((candidate) => candidate.id === routeId);
	return route !== void 0 && isEffectivelyActive(snapshot, route);
}
// src/lib/server/route-lifecycle-server.ts
var RouteLifecycleError = class extends Error {
	status;
	constructor(status, message) {
		super(message);
		this.status = status;
	}
};
function loadLifecycleSnapshot() {
	return {
		clients: listAiClients(),
		routes: listAiRoutes(),
		postRouteIds: listPostRouteIds(),
		globalRouteId: getGlobalAiSettings().routeId
	};
}
function assertRouteSaveAllowed(snapshot, input) {
	if (input.isDefault) {
		const client = snapshot.clients.find((candidate) => candidate.id === input.clientId);
		if (!(input.id ? canMakeDefault(snapshot, input.id) : input.active && client?.active === true)) throw new RouteLifecycleError(400, "Only an active route on an active client can be made the default.");
	}
	const clientActive = snapshot.clients.find((candidate) => candidate.id === input.clientId)?.active ?? false;
	if (input.id && (!input.active || !clientActive) && !canDeactivateRoute(snapshot, input.id)) throw new RouteLifecycleError(409, "At least one effectively active route must remain.");
}
function assertRouteRemovalAllowed(snapshot, routeId) {
	if (!canDeactivateRoute(snapshot, routeId)) throw new RouteLifecycleError(409, "At least one effectively active route must remain.");
}
function assertClientSaveAllowed(snapshot, input) {
	if (input.id && !input.active && !canDeactivateClient(snapshot, input.id)) throw new RouteLifecycleError(409, "At least one effectively active route must remain.");
}
function assertClientRemovalAllowed(snapshot, clientId) {
	if (!canDeactivateClient(snapshot, clientId)) throw new RouteLifecycleError(409, "At least one effectively active route must remain.");
}
// src/lib/server/settings-api.ts
async function readJsonBody(request) {
	try {
		return await request.json();
	} catch {
		error(400, "Request body must contain valid JSON");
	}
}
function rejectInvalidSettingsInput(action) {
	try {
		return action();
	} catch (cause) {
		if (cause instanceof InvalidSettingsInput) error(400, cause.message);
		throw cause;
	}
}
function rejectLifecycleErrors(action) {
	try {
		return action();
	} catch (cause) {
		if (cause instanceof RouteLifecycleError) error(cause.status, cause.message);
		throw cause;
	}
}
export { assertClientSaveAllowed as a, loadLifecycleSnapshot as c, assertClientRemovalAllowed as i, rejectInvalidSettingsInput as n, assertRouteRemovalAllowed as o, rejectLifecycleErrors as r, assertRouteSaveAllowed as s, readJsonBody as t };

//# sourceMappingURL=settings-api.js.map