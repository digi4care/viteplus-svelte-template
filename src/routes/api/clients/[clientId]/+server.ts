import { error, json } from "@sveltejs/kit";
import { deleteAiClient, listAiClients, saveAiClient } from "#lib/server/db";
import { validateClientInput, validateResourceId } from "#lib/server/ai-settings-validation";
import { readJsonBody, rejectInvalidSettingsInput } from "#lib/server/settings-api";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params }) =>
  rejectInvalidSettingsInput(() => {
    const id = validateResourceId(params.clientId, "Client id");
    const client = listAiClients().find((item) => item.id === id);
    if (!client) error(404, "Client not found");
    return json(client);
  });

export const PUT: RequestHandler = async ({ params, request }) => {
  const body = await readJsonBody(request);
  return rejectInvalidSettingsInput(() => {
    const id = validateResourceId(params.clientId, "Client id");
    if (!listAiClients().some((client) => client.id === id)) error(404, "Client not found");
    return json(saveAiClient(validateClientInput(body), id));
  });
};

export const DELETE: RequestHandler = ({ params }) =>
  rejectInvalidSettingsInput(() => {
    const id = validateResourceId(params.clientId, "Client id");
    if (!deleteAiClient(id)) error(404, "Client not found");
    return json({ deleted: true });
  });
