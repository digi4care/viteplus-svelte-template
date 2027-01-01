// src/hooks.server.ts
var fontAssets = {
	"src/lib/assets/fonts/inter-latin-variable.woff2": true,
	"src/lib/assets/fonts/manrope-latin-variable.woff2": true
};
var handle = ({ event, resolve }) => resolve(event, { preload: (asset) => asset.type !== "font" || fontAssets[asset.filename] === true });
export { handle };

//# sourceMappingURL=hooks.server.js.map