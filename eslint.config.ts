import type { Linter } from "eslint";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import * as tsParser from "@typescript-eslint/parser";
import sveltePlugin from "eslint-plugin-svelte";
import svelteParser from "svelte-eslint-parser";

import { coreRules } from "./vite-rules/lint-core";
import { svelteOverride, svelteRules } from "./vite-rules/lint-svelte";
import { typescriptOverride, typescriptRules } from "./vite-rules/lint-typescript";

// Real ESLint + svelte-eslint-parser handles .svelte templates and <script lang="ts">.
// JS/TS and .svelte.ts modules are handled by Oxlint through vite-rules/lint.ts.
export default [
  {
    ignores: [
      "node_modules/**",
      ".svelte-kit/**",
      "build/**",
      "dist/**",
      ".output/**",
      "coverage/**",
      ".beads/**",
    ],
  },
  {
    files: ["**/*.svelte"],
    plugins: {
      // Map @typescript-eslint under "typescript" so sibling rule keys are reused verbatim.
      typescript: tsPlugin,
      svelte: sveltePlugin,
    },
    processor: sveltePlugin.processors[".svelte"],
    languageOptions: {
      parser: svelteParser,
      parserOptions: {
        parser: tsParser,
        project: "./tsconfig.json",
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: [".svelte"],
        ecmaVersion: "latest",
        sourceType: "module",
      },
      globals: { ...svelteOverride.globals },
    },
    rules: {
      ...coreRules,
      ...typescriptRules,
      // Svelte scripts in this template are TypeScript; reuse TS core overrides and rune globals.
      ...typescriptOverride.rules,
      ...svelteRules,
      ...svelteOverride.rules,
      // prefer-const stays "error" via typescriptOverride.rules; $props() lines carry narrow file-level disables.
      // Use the TS-aware plugin rule in TypeScript <script> blocks (avoids false positives on type-only params).
      "no-unused-vars": "off",
      "typescript/no-unused-vars": "error",
      // Explicit options make the rule fire in strict ESM scripts (sibling default options were inert there).
      "svelte/no-inner-declarations": ["error", "both", { blockScopedFunctions: "disallow" }],
    },
  },
] satisfies Linter.Config[];
