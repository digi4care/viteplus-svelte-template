import { error, json } from "@sveltejs/kit";
import { discoverRoute } from "#lib/server/acp-discovery";
import { listAiClients, listAiRoutes } from "#lib/server/db";
import { validateResourceId } from "#lib/server/ai-settings-validation";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({ params }) => {
  const id = validateResourceId(params.routeId, "Route id");
  const route = listAiRoutes().find((item) => item.id === id);
  if (!route) error(404, "Route not found");
  const client = listAiClients().find((item) => item.id === route.clientId);
  if (!client) error(409, "Route client is unavailable");
  if (!client.active) return json({ status: "unverified", message: "Client is inactive." });
  return json(await discoverRoute(route));
};
