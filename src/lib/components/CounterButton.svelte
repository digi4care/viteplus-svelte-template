<script lang="ts">
  interface Props {
    count: number;
    onclick: () => void;
  }

  // eslint-disable-next-line prefer-const -- Svelte 5 $props() uses let so parent prop updates stay reactive
  let { count, onclick }: Props = $props();
</script>

<button
  {onclick}
  class="cursor-pointer rounded-lg border-2 border-border bg-transparent px-8 py-4 text-lg text-text transition-colors hover:border-border-hover"
>
  Clicks: {count}
</button>
