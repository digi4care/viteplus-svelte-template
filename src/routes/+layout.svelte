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

<main>{@render children()}</main>
