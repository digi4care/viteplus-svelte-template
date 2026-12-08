<script lang="ts">
  import favicon from "#lib/assets/svelte.svg";
  import ThemeController from "#lib/components/ThemeController.svelte";
  import type { LayoutProps } from "./$types";
  import "../app.css";

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<header class="flex h-14 items-center justify-end border-b border-border bg-surface px-6">
  <ThemeController />
</header>

<main class="flex flex-1 flex-col">{@render children()}</main>
<footer class="flex justify-center px-6 py-4">
  <p class="text-sm text-text-muted">
    Made by
    <a href="https://github.com/digi4care/viteplus-svelte-template" class="text-accent">Digi4Care</a
    >
  </p>
</footer>
