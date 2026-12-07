import type { Handle } from "@sveltejs/kit/hooks";

const fontAssets: Record<string, true> = {
  "src/lib/assets/fonts/inter-latin-variable.woff2": true,
  "src/lib/assets/fonts/manrope-latin-variable.woff2": true,
};

export const handle: Handle = ({ event, resolve }) =>
  resolve(event, {
    preload: (asset) => asset.type !== "font" || fontAssets[asset.filename] === true,
  });
