<script lang="ts">
  import { page } from "$app/state";
  import favicon from "#lib/assets/svelte.svg";
  import WorkspaceShell from "#lib/components/WorkspaceShell.svelte";
  import type { LayoutProps } from "./$types";
  import "../app.css";

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<WorkspaceShell pathname={page.url.pathname}>{@render children()}</WorkspaceShell>
