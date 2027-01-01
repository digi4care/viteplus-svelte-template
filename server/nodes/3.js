import * as server from '../entries/pages/posts/_page.server.ts.js';

export const index = 3;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/posts/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/posts/+page.server.ts";
export const imports = ["_app/immutable/nodes/3.DbcqGv2F.js","_app/immutable/chunks/fz1F-LCf.js","_app/immutable/chunks/DZgscOHq.js"];
export const stylesheets = [];
export const fonts = [];
