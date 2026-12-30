import { error, json } from "@sveltejs/kit";
import { getPostById, getPostAiSettings, listAiRoutes, savePostAiSettings } from "#lib/server/db";
import { validatePostSettings } from "#lib/server/ai-settings-validation";
import { readJsonBody, rejectInvalidSettingsInput } from "#lib/server/settings-api";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ params }) => {
  const postId = params.postId;
  if (!getPostById(postId)) error(404, "Article not found");
  return json(getPostAiSettings(postId));
};

export const PUT: RequestHandler = async ({ params, request }) => {
  const postId = params.postId;
  if (!getPostById(postId)) error(404, "Article not found");
  const body = await readJsonBody(request);
  return rejectInvalidSettingsInput(() => {
    const settings = validatePostSettings(body);
    if (settings.routeId && !listAiRoutes().some((route) => route.id === settings.routeId)) {
      return json({ error: "Selected route does not exist" }, { status: 400 });
    }
    return json(savePostAiSettings(postId, settings));
  });
};
