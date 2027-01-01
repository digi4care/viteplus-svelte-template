import { i as json, t as error } from "../../../../../chunks/exports.js";
import { b as saveAiClient, m as listAiClients, n as deleteAiClient } from "../../../../../chunks/db.js";
import { a as validateResourceId, n as validateClientInput } from "../../../../../chunks/ai-settings-validation.js";
import { a as assertClientSaveAllowed, c as loadLifecycleSnapshot, i as assertClientRemovalAllowed, n as rejectInvalidSettingsInput, r as rejectLifecycleErrors, t as readJsonBody } from "../../../../../chunks/settings-api.js";
// src/routes/api/clients/[clientId]/+server.ts
var GET = ({ params }) => rejectInvalidSettingsInput(() => {
	const id = validateResourceId(params.clientId, "Client id");
	const client = listAiClients().find((item) => item.id === id);
	if (!client) error(404, "Client not found");
	return json(client);
});
var PUT = async ({ params, request }) => {
	const body = await readJsonBody(request);
	return rejectLifecycleErrors(() => rejectInvalidSettingsInput(() => {
		const id = validateResourceId(params.clientId, "Client id");
		if (!listAiClients().some((client) => client.id === id)) error(404, "Client not found");
		const client = validateClientInput(body);
		assertClientSaveAllowed(loadLifecycleSnapshot(), {
			id,
			active: client.active
		});
		return json(saveAiClient(client, id));
	}));
};
var DELETE = ({ params }) => rejectLifecycleErrors(() => rejectInvalidSettingsInput(() => {
	const id = validateResourceId(params.clientId, "Client id");
	if (!listAiClients().some((client) => client.id === id)) error(404, "Client not found");
	assertClientRemovalAllowed(loadLifecycleSnapshot(), id);
	if (!deleteAiClient(id)) error(404, "Client not found");
	return json({ deleted: true });
}));
export { DELETE, GET, PUT };

//# sourceMappingURL=_server.ts.js.map