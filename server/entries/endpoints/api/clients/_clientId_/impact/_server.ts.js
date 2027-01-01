import { i as json, t as error } from "../../../../../../chunks/exports.js";
import { o as getClientRemovalImpact } from "../../../../../../chunks/db.js";
import { a as validateResourceId } from "../../../../../../chunks/ai-settings-validation.js";
import { n as rejectInvalidSettingsInput } from "../../../../../../chunks/settings-api.js";
// src/routes/api/clients/[clientId]/impact/+server.ts
var GET = ({ params }) => rejectInvalidSettingsInput(() => {
	const id = validateResourceId(params.clientId, "Client id");
	const impact = getClientRemovalImpact(id);
	if (!impact) error(404, "Client not found");
	return json(impact);
});
export { GET };

//# sourceMappingURL=_server.ts.js.map