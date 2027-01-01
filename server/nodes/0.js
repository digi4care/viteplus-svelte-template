import * as universal from '../entries/pages/_layout.ts.js';

export const index = 0;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_layout.svelte.js')).default;
export { universal };
export const universal_id = "src/routes/+layout.ts";
export const imports = ["_app/immutable/nodes/0.CQjU9z4F.js","_app/immutable/chunks/DZgscOHq.js","_app/immutable/chunks/fz1F-LCf.js","_app/immutable/chunks/QtQZnBOP.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/BfObxM3J.js","_app/immutable/chunks/CxnYYUpT.js","_app/immutable/chunks/B9HtgYTS.js"];
export const stylesheets = ["_app/immutable/assets/0.Cc564szB.css"];
export const fonts = [{"file":"_app/immutable/assets/inter-latin-variable.Dx4kXJAl.woff2","filename":"src/lib/assets/fonts/inter-latin-variable.woff2"},{"file":"_app/immutable/assets/manrope-latin-variable.B6Sd7_ZV.woff2","filename":"src/lib/assets/fonts/manrope-latin-variable.woff2"}];
