import { error, json } from "@sveltejs/kit";
import { getClientRemovalImpact } from "#lib/server/db";
import { validateResourceId } from "#lib/server/ai-settings-validation";
import { rejectInvalidSettingsInput } from "#lib/server/settings-api";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params }) =>
  rejectInvalidSettingsInput(() => {
    const id = validateResourceId(params.clientId, "Client id");
    const impact = getClientRemovalImpact(id);
    if (!impact) error(404, "Client not found");
    return json(impact);
  });
