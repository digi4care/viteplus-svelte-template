<script lang="ts">
  import { sum } from "#lib/sum";
  import CounterButton from "./CounterButton.svelte";

  let count = $state(0);
</script>

<CounterButton {count} onclick={() => (count = sum(() => count, 1).value)} />
