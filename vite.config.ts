import { defineConfig } from "vite-plus";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";

import adapter from "@sveltejs/adapter-static";
import pkg from "./package.json" with { type: "json" };
import { lint } from "./vite-rules/lint";
import { fmt } from "./vite-rules/fmt";
import { staged } from "./vite-rules/staged";

const dev = process.env.NODE_ENV === "development";

export default defineConfig({
  resolve: process.env.VITEST ? { conditions: ["browser"] } : undefined,
  plugins: [
    tailwindcss(),
    sveltekit({
      // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
      // See https://svelte.dev/docs/kit/adapters for more information about adapters.
      adapter: adapter({ pages: "build", assets: "build", precompress: true }),
      // required for hosting on Github Pages. If this is not in your case, just delete below 3 lines.
      paths: {
        base: dev ? "" : `/${pkg.name}`,
      },
      dynamicCompileOptions: ({ filename }) =>
        filename.includes("node_modules") ? undefined : { runes: true },
    }),
  ],
  staged,
  lint,
  test: {
    // Vitest v4 compatibility: preserve mock call history.
    // Remove after tests no longer rely on calls from setup or earlier tests.
    // https://viteplus.dev/guide/vitest-v5#remove-unneeded-compatibility-settings
    // https://vitest.dev/guide/migration/#clearmocks-is-enabled-by-default
    clearMocks: false,
    include: ["src/**/*.test.svelte.ts"],
  },
  fmt,
});
