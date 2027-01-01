import { error, json } from "@sveltejs/kit";
import { deleteAiRoute, listAiClients, listAiRoutes, saveAiRoute } from "#lib/server/db";
import { validateResourceId, validateRouteInput } from "#lib/server/ai-settings-validation";
import {
  readJsonBody,
  rejectInvalidSettingsInput,
  rejectLifecycleErrors,
} from "#lib/server/settings-api";
import {
  assertRouteRemovalAllowed,
  assertRouteSaveAllowed,
  loadLifecycleSnapshot,
} from "#lib/server/route-lifecycle-server";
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
  return rejectLifecycleErrors(() =>
    rejectInvalidSettingsInput(() => {
      const id = validateResourceId(params.routeId, "Route id");
      if (!listAiRoutes().some((route) => route.id === id)) error(404, "Route not found");
      const route = validateRouteInput(body);
      if (!listAiClients().some((client) => client.id === route.clientId)) {
        return json({ error: "Route client does not exist" }, { status: 400 });
      }
      assertRouteSaveAllowed(loadLifecycleSnapshot(), {
        id,
        clientId: route.clientId,
        active: route.active,
        isDefault: route.isDefault,
      });
      return json(saveAiRoute(route, id));
    }),
  );
};

export const DELETE: RequestHandler = ({ params }) =>
  rejectLifecycleErrors(() =>
    rejectInvalidSettingsInput(() => {
      const id = validateResourceId(params.routeId, "Route id");
      if (!listAiRoutes().some((route) => route.id === id)) error(404, "Route not found");
      assertRouteRemovalAllowed(loadLifecycleSnapshot(), id);
      if (!deleteAiRoute(id)) error(404, "Route not found");
      return json({ deleted: true });
    }),
  );
