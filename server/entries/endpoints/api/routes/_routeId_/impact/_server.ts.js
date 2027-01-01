import { i as json, t as error } from "../../../../../../chunks/exports.js";
import { f as getRouteRemovalImpact } from "../../../../../../chunks/db.js";
import { a as validateResourceId } from "../../../../../../chunks/ai-settings-validation.js";
import { n as rejectInvalidSettingsInput } from "../../../../../../chunks/settings-api.js";
// src/routes/api/routes/[routeId]/impact/+server.ts
var GET = ({ params }) => rejectInvalidSettingsInput(() => {
	const id = validateResourceId(params.routeId, "Route id");
	const impact = getRouteRemovalImpact(id);
	if (!impact) error(404, "Route not found");
	return json(impact);
});
export { GET };

//# sourceMappingURL=_server.ts.js.map