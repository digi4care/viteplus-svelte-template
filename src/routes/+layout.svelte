<script lang="ts">
  import favicon from "#lib/assets/svelte.svg";
  import ThemeController from "#lib/components/ThemeController.svelte";
  import type { LayoutProps } from "./$types";
  import "../app.css";

  // eslint-disable-next-line prefer-const -- Svelte 5 $props() uses let so parent prop updates stay reactive
  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<header class="site-header flex items-center justify-end">
  <nav aria-label="Primary navigation" class="primary-navigation">
    <div class="primary-navigation-links">
      <a href="#home">Home</a>
      <a href="#projects">Projects</a>
      <a href="#about">About</a>
    </div>
    <ThemeController />
  </nav>
</header>

<main class="flex flex-1 flex-col">{@render children()}</main>
<footer class="flex justify-center px-6 py-4">
  <p class="text-sm text-text-muted">
    Made by
    <a href="https://github.com/digi4care/viteplus-svelte-template" class="text-accent">Digi4Care</a
    >
  </p>
</footer>
