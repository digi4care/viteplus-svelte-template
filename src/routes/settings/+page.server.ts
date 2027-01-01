import { listAiClients, listAiRoutes, getGlobalAiSettings } from "#lib/server/db";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = () => ({
  clients: listAiClients(),
  routes: listAiRoutes(),
  globals: getGlobalAiSettings(),
});
