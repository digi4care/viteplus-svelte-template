import { error, json } from "@sveltejs/kit";
import { getRouteRemovalImpact } from "#lib/server/db";
import { validateResourceId } from "#lib/server/ai-settings-validation";
import { rejectInvalidSettingsInput } from "#lib/server/settings-api";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params }) =>
  rejectInvalidSettingsInput(() => {
    const id = validateResourceId(params.routeId, "Route id");
    const impact = getRouteRemovalImpact(id);
    if (!impact) error(404, "Route not found");
    return json(impact);
  });
