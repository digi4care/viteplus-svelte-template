import { error, json } from "@sveltejs/kit";
import { deleteAiClient, listAiClients, saveAiClient } from "#lib/server/db";
import { validateClientInput, validateResourceId } from "#lib/server/ai-settings-validation";
import {
  readJsonBody,
  rejectInvalidSettingsInput,
  rejectLifecycleErrors,
} from "#lib/server/settings-api";
import {
  assertClientRemovalAllowed,
  assertClientSaveAllowed,
  loadLifecycleSnapshot,
} from "#lib/server/route-lifecycle-server";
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
  return rejectLifecycleErrors(() =>
    rejectInvalidSettingsInput(() => {
      const id = validateResourceId(params.clientId, "Client id");
      if (!listAiClients().some((client) => client.id === id)) error(404, "Client not found");
      const client = validateClientInput(body);
      assertClientSaveAllowed(loadLifecycleSnapshot(), { id, active: client.active });
      return json(saveAiClient(client, id));
    }),
  );
};

export const DELETE: RequestHandler = ({ params }) =>
  rejectLifecycleErrors(() =>
    rejectInvalidSettingsInput(() => {
      const id = validateResourceId(params.clientId, "Client id");
      if (!listAiClients().some((client) => client.id === id)) error(404, "Client not found");
      assertClientRemovalAllowed(loadLifecycleSnapshot(), id);
      if (!deleteAiClient(id)) error(404, "Client not found");
      return json({ deleted: true });
    }),
  );
