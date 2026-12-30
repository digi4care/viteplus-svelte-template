import { defineConfig } from "vite-plus";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";

import adapter from "@sveltejs/adapter-node";

export default defineConfig({
  resolve: process.env.VITEST ? { conditions: ["browser"] } : undefined,
  plugins: [
    tailwindcss(),
    sveltekit({
      // See https://svelte.dev/docs/kit/adapters for more information about adapters.
      adapter: adapter(),
      dynamicCompileOptions: ({ filename }) =>
        filename.includes("node_modules") ? undefined : { runes: true },
    }),
  ],
  staged: {
    "*": ["vp check --fix", () => "fallow audit --quiet"],
  },
  lint: {
    ignorePatterns: ["**/*.test.svelte.ts", "**/*.spec.svelte.ts"],
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    // Vitest v4 compatibility: preserve mock call history.
    // Remove after tests no longer rely on calls from setup or earlier tests.
    // https://viteplus.dev/guide/vitest-v5#remove-unneeded-compatibility-settings
    // https://vitest.dev/guide/migration/#clearmocks-is-enabled-by-default
    clearMocks: false,
    include: ["src/**/*.test.svelte.ts"],
  },
  fmt: {
    ignorePatterns: [".beads/**"],
    svelte: true,
  },
});
