import type { OxlintConfig } from "vite-plus/lint";

// Svelte rules, override globals, and rune globals from svelte-page-builder.
export const svelteRules = {
  "svelte/comment-directive": "error",
  "svelte/infinite-reactive-loop": "error",
  "svelte/no-at-debug-tags": "warn",
  "svelte/no-at-html-tags": "error",
  "svelte/no-dom-manipulating": "error",
  "svelte/no-dupe-else-if-blocks": "error",
  "svelte/no-dupe-on-directives": "error",
  "svelte/no-dupe-style-properties": "error",
  "svelte/no-dupe-use-directives": "error",
  "svelte/no-export-load-in-svelte-module-in-kit-pages": "error",
  "svelte/no-immutable-reactive-statements": "error",
  "svelte/no-inner-declarations": "error",
  "svelte/no-inspect": "warn",
  "svelte/no-navigation-without-resolve": "error",
  "svelte/no-not-function-handler": "error",
  "svelte/no-object-in-text-mustaches": "error",
  "svelte/no-raw-special-elements": "error",
  "svelte/no-reactive-functions": "error",
  "svelte/no-reactive-literals": "error",
  "svelte/no-reactive-reassign": "error",
  "svelte/no-shorthand-style-property-overrides": "error",
  "svelte/no-store-async": "error",
  "svelte/no-svelte-internal": "error",
  "svelte/no-unknown-style-directive-property": "error",
  "svelte/no-unnecessary-state-wrap": "error",
  "svelte/no-unused-props": "error",
  "svelte/no-unused-svelte-ignore": "error",
  "svelte/no-useless-children-snippet": "error",
  "svelte/no-useless-mustaches": "error",
  "svelte/prefer-svelte-reactivity": "error",
  "svelte/prefer-writable-derived": "error",
  "svelte/require-each-key": "error",
  "svelte/require-event-dispatcher-types": "error",
  "svelte/require-store-reactive-access": "error",
  "svelte/system": "error",
  "svelte/valid-each-key": "error",
  "svelte/valid-prop-names-in-kit-pages": "error",
} satisfies NonNullable<OxlintConfig["rules"]>;

// Svelte 5 script-level rules also applied by Oxlint to .ts and .svelte.ts modules;
// template rules and template semantics run in ESLint via eslint.config.ts.
export const svelteScriptRules = {
  "svelte/no-inspect": svelteRules["svelte/no-inspect"],
  "svelte/no-navigation-without-resolve": svelteRules["svelte/no-navigation-without-resolve"],
  "svelte/no-store-async": svelteRules["svelte/no-store-async"],
  "svelte/no-svelte-internal": svelteRules["svelte/no-svelte-internal"],
  "svelte/no-unnecessary-state-wrap": svelteRules["svelte/no-unnecessary-state-wrap"],
  "svelte/prefer-svelte-reactivity": svelteRules["svelte/prefer-svelte-reactivity"],
  "svelte/prefer-writable-derived": svelteRules["svelte/prefer-writable-derived"],
} satisfies NonNullable<OxlintConfig["rules"]>;

export const svelteOverride = {
  files: ["*.svelte", "**/*.svelte"],
  rules: {
    "no-inner-declarations": "off",
    "no-self-assign": "off",
  },
  jsPlugins: ["eslint-plugin-svelte"],
  globals: {
    $state: "readonly",
    $derived: "readonly",
    $effect: "readonly",
    $props: "readonly",
    $bindable: "readonly",
    $inspect: "readonly",
    $host: "readonly",
  },
} satisfies NonNullable<OxlintConfig["overrides"]>[number];
