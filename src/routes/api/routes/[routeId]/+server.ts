import { error, json } from "@sveltejs/kit";
import { deleteAiRoute, listAiClients, listAiRoutes, saveAiRoute } from "#lib/server/db";
import { validateResourceId, validateRouteInput } from "#lib/server/ai-settings-validation";
import { readJsonBody, rejectInvalidSettingsInput } from "#lib/server/settings-api";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params }) =>
  rejectInvalidSettingsInput(() => {
    const id = validateResourceId(params.routeId, "Route id");
    const route = listAiRoutes().find((item) => item.id === id);
    if (!route) error(404, "Route not found");
    return json(route);
  });

export const PUT: RequestHandler = async ({ params, request }) => {
  const body = await readJsonBody(request);
  return rejectInvalidSettingsInput(() => {
    const id = validateResourceId(params.routeId, "Route id");
    if (!listAiRoutes().some((route) => route.id === id)) error(404, "Route not found");
    const route = validateRouteInput(body);
    if (!listAiClients().some((client) => client.id === route.clientId)) {
      return json({ error: "Route client does not exist" }, { status: 400 });
    }
    return json(saveAiRoute(route, id));
  });
};

export const DELETE: RequestHandler = ({ params }) =>
  rejectInvalidSettingsInput(() => {
    const id = validateResourceId(params.routeId, "Route id");
    if (!deleteAiRoute(id)) error(404, "Route not found");
    return json({ deleted: true });
  });
