<script lang="ts">
  import { onMount } from "svelte";
  import {
    readThemePreference,
    resolveThemeMode,
    writeThemePreference,
    type ThemeMode,
  } from "#lib/theme";
  import ThemeSelector from "./ThemeSelector.svelte";

  const themeOptions: { value: ThemeMode; label: string }[] = [
    { value: "system", label: "System" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ];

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

<ThemeSelector {theme} options={themeOptions} onchange={chooseTheme} />
