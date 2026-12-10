<script lang="ts">
  import svelte from "#lib/assets/svelte.svg";
  import viteplus from "#lib/assets/viteplus.svg";
  import ClickCounter from "#lib/components/ClickCounter.svelte";
</script>

<svelte:head>
  <title>VitePlus + SvelteKit</title>
</svelte:head>

<section
  id="home"
  aria-labelledby="home-title"
  class="flex flex-1 flex-col items-center justify-center gap-8 p-8 text-center"
>
  <div class="flex items-center gap-8 max-[374px]:gap-4">
    <img
      src={viteplus}
      alt="VitePlus"
      class="h-32 max-[374px]:h-24 transition-opacity duration-300 hover:opacity-80"
    />
    <span class="text-5xl font-light text-text-muted">+</span>
    <img
      src={svelte}
      alt="Svelte"
      class="h-32 max-[374px]:h-24 transition-opacity duration-300 hover:opacity-80"
    />
  </div>
  <h1 id="home-title" class="text-5xl font-bold">VitePlus + SvelteKit</h1>
  <p class="text-xl text-text-muted">Modern, fast and optimized development environment</p>
  <p class="text-sm text-text-muted">
    This is a fictional portfolio demo; the people and projects described here are made up.
  </p>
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
</section>

<section id="projects" aria-labelledby="projects-title" class="mx-auto w-full max-w-3xl px-6 py-12">
  <h2 id="projects-title" class="text-3xl font-bold">Projects</h2>
  <p class="mt-4 text-text-muted">
    Fictional demo projects: an imaginary neighborhood garden planner and a made-up recipe journal.
  </p>
</section>

<section id="about" aria-labelledby="about-title" class="mx-auto w-full max-w-3xl px-6 py-12">
  <h2 id="about-title" class="text-3xl font-bold">About</h2>
  <p class="mt-4 text-text-muted">
    This profile is fictional and exists only to demonstrate a same-page portfolio layout.
  </p>
</section>
