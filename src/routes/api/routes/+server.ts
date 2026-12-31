import { json } from "@sveltejs/kit";
import { listAiClients, listAiRoutes, saveAiRoute } from "#lib/server/db";
import { validateRouteInput } from "#lib/server/ai-settings-validation";
import {
  readJsonBody,
  rejectInvalidSettingsInput,
  rejectLifecycleErrors,
} from "#lib/server/settings-api";
import { assertRouteSaveAllowed, loadLifecycleSnapshot } from "#lib/server/route-lifecycle-server";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = () => json({ routes: listAiRoutes() });

export const POST: RequestHandler = async ({ request }) => {
  const body = await readJsonBody(request);
  return rejectLifecycleErrors(() =>
    rejectInvalidSettingsInput(() => {
      const route = validateRouteInput(body);
      if (!listAiClients().some((client) => client.id === route.clientId)) {
        return json({ error: "Route client does not exist" }, { status: 400 });
      }
      assertRouteSaveAllowed(loadLifecycleSnapshot(), {
        id: null,
        clientId: route.clientId,
        active: route.active,
        isDefault: route.isDefault,
      });
      return json(saveAiRoute(route), { status: 201 });
    }),
  );
};
