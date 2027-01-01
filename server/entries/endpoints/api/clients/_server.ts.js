import { i as json } from "../../../../chunks/exports.js";
import { b as saveAiClient, m as listAiClients } from "../../../../chunks/db.js";
import { n as validateClientInput } from "../../../../chunks/ai-settings-validation.js";
import { n as rejectInvalidSettingsInput, t as readJsonBody } from "../../../../chunks/settings-api.js";
// src/routes/api/clients/+server.ts
var GET = () => json({ clients: listAiClients() });
var POST = async ({ request }) => {
	const body = await readJsonBody(request);
	return rejectInvalidSettingsInput(() => json(saveAiClient(validateClientInput(body)), { status: 201 }));
};
export { GET, POST };

//# sourceMappingURL=_server.ts.js.map