import type { OxlintConfig } from "vite-plus/lint";

import { coreRules } from "./lint-core";
import { svelteScriptRules } from "./lint-svelte";
import { typescriptOverride, typescriptRules } from "./lint-typescript";

export const lint: OxlintConfig = {
  plugins: ["oxc", "typescript", "unicorn", "vitest"],
  jsPlugins: ["eslint-plugin-svelte", { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
  categories: { correctness: "warn" },
  env: { builtin: true, browser: true, node: true },
  // .svelte files are linted by ESLint (eslint.config.ts), never by Oxlint.
  ignorePatterns: ["**/*.svelte", "**/*.test.svelte.ts", "**/*.spec.svelte.ts"],
  // typeCheck off avoids tsrs false TS2304 on .svelte.ts rune globals; svelte-check --tsgo checks types.
  options: { typeAware: true, typeCheck: false },
  rules: {
    ...coreRules,
    ...typescriptRules,
    ...svelteScriptRules,
    "vite-plus/prefer-vite-plus-imports": "error",
  },
  overrides: [typescriptOverride],
};
