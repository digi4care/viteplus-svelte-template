import { h as listAiRoutes, m as listAiClients, s as getGlobalAiSettings } from "../../../chunks/db.js";
// src/routes/settings/+page.server.ts
var load = () => ({
	clients: listAiClients(),
	routes: listAiRoutes(),
	globals: getGlobalAiSettings()
});
export { load };

//# sourceMappingURL=_page.server.ts.js.map