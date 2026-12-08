<script lang="ts">
  import { tick } from "svelte";
  import type { ThemeMode } from "#lib/theme";

  interface Props {
    theme: ThemeMode | null;
    options: readonly { value: ThemeMode; label: string }[];
    onchange: (mode: ThemeMode) => void;
  }

  let { theme, options, onchange }: Props = $props();
  let open = $state(false);
  let trigger: HTMLButtonElement | undefined;
  let panel: HTMLFieldSetElement | undefined;
  let placement = $state<"above" | "below">("below");
  let maxPanelHeight = $state<string | undefined>();

  function toggle() {
    open = !open;
    if (open) void updatePanelPlacement();
  }

  async function updatePanelPlacement() {
    await tick();
    if (!open || !trigger || !panel) return;

    const triggerRect = trigger.getBoundingClientRect();
    const panelStyle = getComputedStyle(panel);
    const gap = Math.max(
      Number.parseFloat(panelStyle.marginTop),
      Number.parseFloat(panelStyle.marginBottom),
    );
    const availableAbove = Math.max(0, triggerRect.top - gap);
    const availableBelow = Math.max(0, window.innerHeight - triggerRect.bottom - gap);
    const preferred =
      triggerRect.top + triggerRect.height / 2 > window.innerHeight / 2 ? "above" : "below";
    const preferredSpace = preferred === "above" ? availableAbove : availableBelow;
    const nextPlacement =
      preferredSpace >= panel.scrollHeight
        ? preferred
        : availableAbove >= availableBelow
          ? "above"
          : "below";

    placement = nextPlacement;
    maxPanelHeight = `${nextPlacement === "above" ? availableAbove : availableBelow}px`;
  }

  function handleResize() {
    if (open) void updatePanelPlacement();
  }

  function close(restoreFocus = false) {
    open = false;
    if (restoreFocus) trigger?.focus();
  }

  function choose(mode: ThemeMode) {
    onchange(mode);
    close(true);
  }

  function closeIfSelected(mode: ThemeMode) {
    if (theme === mode) close(true);
  }

  function handleEscape(event: KeyboardEvent) {
    if (event.key !== "Escape" || !open) return;
    event.preventDefault();
    close(true);
  }
</script>

<svelte:window onresize={handleResize} />

<div class="relative inline-flex">
  <button
    bind:this={trigger}
    type="button"
    aria-label="Choose color theme"
    aria-expanded={open}
    aria-controls="theme-options"
    class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-text hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent"
    onclick={toggle}
    onkeydown={handleEscape}
  >
    <svg
      data-theme-icon="system"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="h-5 w-5"
    >
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8m-4-4v4" />
    </svg>
    <svg
      data-theme-icon="light"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="h-5 w-5"
    >
      <circle cx="12" cy="12" r="4" />
      <path
        d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"
      />
    </svg>
    <svg
      data-theme-icon="dark"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="h-5 w-5"
    >
      <path d="M20.8 13.2A8.5 8.5 0 0 1 10.8 3.2a8.6 8.6 0 1 0 10 10Z" />
    </svg>
  </button>

  <fieldset
    bind:this={panel}
    id="theme-options"
    aria-label="Theme mode"
    hidden={!open}
    style:max-height={maxPanelHeight}
    class={`absolute right-0 z-50 flex max-h-[calc(100dvh-1rem)] w-40 flex-col gap-0.5 overflow-y-auto rounded-xl border border-border bg-background p-1 shadow-lg ${placement === "above" ? "bottom-full mb-2" : "top-full mt-2"}`}
  >
    <legend class="sr-only">Theme mode</legend>
    {#each options as option (option.value)}
      <label
        data-theme-option={option.value}
        class={`flex cursor-pointer items-center rounded-lg px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-accent ${theme !== null && theme === option.value ? "bg-surface text-text shadow-sm" : "text-text-muted hover:text-text"}`}
      >
        <input
          class="sr-only"
          type="radio"
          name="theme"
          value={option.value}
          checked={theme !== null && theme === option.value}
          onchange={() => choose(option.value)}
          onclick={() => closeIfSelected(option.value)}
          onkeydown={handleEscape}
        />
        {option.label}
      </label>
    {/each}
  </fieldset>
</div>
