import * as server from '../entries/pages/settings/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/settings/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/settings/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.qWJc5tIY.js","_app/immutable/chunks/fz1F-LCf.js","_app/immutable/chunks/xMh3wURB.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/BfObxM3J.js","_app/immutable/chunks/QtQZnBOP.js","_app/immutable/chunks/DZgscOHq.js"];
export const stylesheets = [];
export const fonts = [];
