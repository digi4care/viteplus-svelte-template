<script lang="ts">
  import svelte from "#lib/assets/svelte.svg";
  import viteplus from "#lib/assets/viteplus.svg";
  import ClickCounter from "#lib/components/ClickCounter.svelte";
</script>

<div
  class="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-8 p-8 text-center"
>
  <div class="flex items-center gap-8">
    <img
      src={viteplus}
      alt="VitePlus"
      class="h-32 transition-opacity duration-300 hover:opacity-80"
    />
    <span class="text-5xl font-light text-text-muted">+</span>
    <img src={svelte} alt="Svelte" class="h-32 transition-opacity duration-300 hover:opacity-80" />
  </div>
  <h1 class="text-5xl font-bold">VitePlus + SvelteKit</h1>
  <p class="text-xl text-text-muted">Modern, fast and optimized development environment</p>
  <div class="flex flex-wrap justify-center gap-8">
    <a
      href="https://viteplus.dev"
      target="_blank"
      rel="noopener noreferrer"
      class="rounded-lg border border-border px-6 py-3 text-accent transition-colors hover:border-border-hover"
    >
      VitePlus Documentation
    </a>
    <a
      href="https://svelte.dev/docs/kit"
      target="_blank"
      rel="noopener noreferrer"
      class="rounded-lg border border-border px-6 py-3 text-accent transition-colors hover:border-border-hover"
    >
      SvelteKit Documentation
    </a>
  </div>
  <ClickCounter />

  <p class="text-sm text-text-muted">
    Made by
    <a href="https://github.com/digi4care/viteplus-svelte-template" class="text-accent">Digi4Care</a
    >
  </p>
</div>
