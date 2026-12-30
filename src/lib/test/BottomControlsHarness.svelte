<script lang="ts">
  import WorkspaceShell from "#lib/components/WorkspaceShell.svelte";

  let { pathname = "/posts" }: { pathname?: string } = $props();
</script>

<WorkspaceShell {pathname}>
  <div>Test page content</div>
</WorkspaceShell>
