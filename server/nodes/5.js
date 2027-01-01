import * as server from '../entries/pages/posts/new/_page.server.ts.js';

export const index = 5;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/posts/new/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/posts/new/+page.server.ts";
export const imports = ["_app/immutable/nodes/5.BxS6OJjO.js","_app/immutable/chunks/fz1F-LCf.js"];
export const stylesheets = [];
export const fonts = [];
