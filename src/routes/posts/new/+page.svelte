<script lang="ts">
  import type { PageProps } from "./$types";

  let { form }: PageProps = $props();

  // Re-populate the title only after a failed submission (form.title exists).
  // Never bind `value` reactively: re-applying `form?.title ?? ""` on hydration
  // would erase a title the user typed before hydration completed.
  let titleEl = $state<HTMLInputElement | null>(null);
  $effect(() => {
    if (form?.title && titleEl) titleEl.value = form.title;
  });
</script>

<svelte:head>
  <title>New draft</title>
</svelte:head>

<section class="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
  <div class="flex flex-col gap-2">
    <p class="text-sm font-medium uppercase tracking-[0.18em] text-text-muted">Draft</p>
    <h1 class="text-4xl font-bold tracking-tight">New draft</h1>
    <p class="max-w-2xl text-sm text-text-muted">
      Give your draft a title. You can write the content next.
    </p>
  </div>

  <form
    method="POST"
    class="flex flex-col gap-5 rounded-2xl border border-border bg-surface/70 p-6"
  >
    <div class="flex flex-col gap-2">
      <label for="title" class="text-sm font-medium">Title</label>
      <input
        id="title"
        name="title"
        type="text"
        required
        bind:this={titleEl}
        aria-invalid={form?.error ? "true" : undefined}
        aria-describedby={form?.error ? "title-error" : undefined}
        class="w-full rounded-lg border border-border bg-background px-3 py-2 text-text outline-none transition-colors focus:border-border-hover"
        autocomplete="off"
      />
      {#if form?.error}
        <p id="title-error" class="text-sm font-medium text-error" role="alert">{form.error}</p>
      {/if}
    </div>

    <div class="flex items-center gap-3">
      <button
        type="submit"
        class="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90"
      >
        Create draft
      </button>
      <a href="/posts" class="text-sm text-text-muted underline-offset-4 hover:underline">Cancel</a>
    </div>
  </form>
</section>
