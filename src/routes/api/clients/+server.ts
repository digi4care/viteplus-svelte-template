import { json } from "@sveltejs/kit";
import { listAiClients, saveAiClient } from "#lib/server/db";
import { validateClientInput } from "#lib/server/ai-settings-validation";
import { readJsonBody, rejectInvalidSettingsInput } from "#lib/server/settings-api";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = () => json({ clients: listAiClients() });

export const POST: RequestHandler = async ({ request }) => {
  const body = await readJsonBody(request);
  return rejectInvalidSettingsInput(() =>
    json(saveAiClient(validateClientInput(body)), { status: 201 }),
  );
};
