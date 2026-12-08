<script lang="ts">
  import type { ThemeMode } from "#lib/theme";

  interface Props {
    theme: ThemeMode | null;
    options: readonly { value: ThemeMode; label: string }[];
    onchange: (mode: ThemeMode) => void;
  }

  let { theme, options, onchange }: Props = $props();
</script>

<fieldset
  aria-label="Theme mode"
  class="inline-flex items-center gap-1 rounded-xl border border-border bg-background p-1"
>
  <legend class="sr-only">Theme mode</legend>
  {#each options as option (option.value)}
    <label
      data-theme-option={option.value}
      class={`cursor-pointer rounded-lg px-4 py-2 text-sm focus-within:ring-2 focus-within:ring-accent ${theme !== null && theme === option.value ? "bg-surface text-text shadow-sm" : "text-text-muted hover:text-text"}`}
    >
      <input
        class="sr-only"
        type="radio"
        name="theme"
        value={option.value}
        checked={theme !== null && theme === option.value}
        onchange={() => onchange(option.value)}
      />
      {option.label}
    </label>
  {/each}
</fieldset>
