import * as server from '../entries/pages/posts/_postId_integer_/_page.server.ts.js';

export const index = 4;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/posts/_postId_integer_/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/posts/[postId=integer]/+page.server.ts";
export const imports = ["_app/immutable/nodes/4.EeRzrFzN.js","_app/immutable/chunks/fz1F-LCf.js","_app/immutable/chunks/DZgscOHq.js","_app/immutable/chunks/B9HtgYTS.js"];
export const stylesheets = ["_app/immutable/assets/4.YtizE5Ub.css"];
export const fonts = [];
