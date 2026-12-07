<script lang="ts">
  import { onMount } from "svelte";
  import favicon from "#lib/assets/svelte.svg";
  import {
    readThemePreference,
    resolveThemeMode,
    writeThemePreference,
    type ThemeMode,
  } from "#lib/theme";
  import "../app.css";

  const themeOptions: { value: ThemeMode; label: string }[] = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ];

  let { children } = $props();
  let theme = $state<ThemeMode>("system");
  let systemTheme: MediaQueryList | undefined;

  function applyTheme(mode: ThemeMode) {
    const resolved = resolveThemeMode(mode, systemTheme?.matches ?? false);
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
  }

  function chooseTheme(mode: ThemeMode) {
    theme = mode;
    applyTheme(mode);
    writeThemePreference(() => window.localStorage, mode);
  }

  onMount(() => {
    systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    theme = readThemePreference(() => window.localStorage);
    applyTheme(theme);

    const syncSystemTheme = () => {
      if (theme === "system") applyTheme("system");
    };

    systemTheme.addEventListener("change", syncSystemTheme);
    return () => {
      systemTheme?.removeEventListener("change", syncSystemTheme);
      systemTheme = undefined;
    };
  });
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<header class="flex h-14 items-center justify-end border-b border-border bg-surface px-6">
  <fieldset
    aria-label="Theme mode"
    class="inline-flex items-center gap-1 rounded-xl border border-border bg-background p-1"
  >
    <legend class="sr-only">Theme mode</legend>
    {#each themeOptions as option (option.value)}
      <label
        class={`cursor-pointer rounded-lg px-4 py-2 text-sm focus-within:ring-2 focus-within:ring-accent ${theme === option.value ? "bg-surface text-text shadow-sm" : "text-text-muted hover:text-text"}`}
      >
        <input
          class="sr-only"
          type="radio"
          name="theme"
          value={option.value}
          bind:group={theme}
          onchange={() => chooseTheme(option.value)}
        />
        {option.label}
      </label>
    {/each}
  </fieldset>
</header>

<main>{@render children()}</main>
