import { json } from "@sveltejs/kit";
import { getGlobalAiSettings, listAiRoutes, saveGlobalAiSettings } from "#lib/server/db";
import { validateGlobalSettings } from "#lib/server/ai-settings-validation";
import { readJsonBody, rejectInvalidSettingsInput } from "#lib/server/settings-api";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = () => json(getGlobalAiSettings());

export const PUT: RequestHandler = async ({ request }) => {
  const body = await readJsonBody(request);
  return rejectInvalidSettingsInput(() => {
    const settings = validateGlobalSettings(body);
    if (settings.routeId && !listAiRoutes().some((route) => route.id === settings.routeId)) {
      return json({ error: "Selected route does not exist" }, { status: 400 });
    }
    return json(saveGlobalAiSettings(settings));
  });
};
