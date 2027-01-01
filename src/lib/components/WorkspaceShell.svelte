<script lang="ts">
  import { onMount } from "svelte";
  import ThemeController from "#lib/components/ThemeController.svelte";
  import { readStoredLastArticleId, resolveEditorHref } from "#lib/last-article";
  import type { Snippet } from "svelte";

  interface Props {
    pathname: string;
    children: Snippet;
  }

  let { pathname, children }: Props = $props();
  let isCollapsed = $state(false);
  let isDrawerOpen = $state(false);
  let editorHref = $state("/posts/new");

  const isHome = $derived(pathname === "/");
  const isEditor = $derived(pathname === "/posts/new" || /^\/posts\/\d+/.test(pathname));
  const isPosts = $derived(pathname === "/posts");
  const isSettings = $derived(pathname.startsWith("/settings"));
  const pageTitle = $derived(
    isHome ? "Home" : isEditor ? "Editor" : isSettings ? "Settings" : "Articles",
  );

  function closeDrawer() {
    isDrawerOpen = false;
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") closeDrawer();
  }

  onMount(() => {
    editorHref = resolveEditorHref(readStoredLastArticleId());
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  });
</script>

<div
  class="app-shell"
  class:is-collapsed={isCollapsed}
  class:is-drawer-open={isDrawerOpen}
  class:is-editor={isEditor}
>
  {#if isDrawerOpen}
    <button
      class="workspace-scrim"
      type="button"
      aria-label="Close navigation"
      onclick={closeDrawer}
    ></button>
  {/if}

  <aside class="workspace-sidebar" id="workspace-navigation" aria-label="Primary navigation">
    <div class="workspace-brand-row">
      <a class="workspace-brand" href="/" onclick={closeDrawer}
        ><span class="brand-mark" aria-hidden="true">▤</span><span>Draftroom</span></a
      >
      <button
        class="workspace-shell-button"
        type="button"
        aria-label={isCollapsed ? "Expand navigation" : "Collapse navigation"}
        aria-controls="workspace-navigation"
        aria-expanded={!isCollapsed}
        title={isCollapsed ? "Expand navigation" : "Collapse navigation"}
        onclick={() => (isCollapsed = !isCollapsed)}
      >
        <span aria-hidden="true">{isCollapsed ? "›" : "‹"}</span>
      </button>
    </div>

    <nav aria-label="Workspace">
      <p class="workspace-nav-label">Workspace</p>
      <div class="workspace-nav-list">
        <a
          class="workspace-nav-link"
          href="/"
          aria-current={isHome ? "page" : undefined}
          onclick={closeDrawer}
        >
          <span class="nav-icon" aria-hidden="true">▦</span><span>Home</span>
        </a>
        <a
          class="workspace-nav-link"
          href="/posts"
          aria-current={isPosts ? "page" : undefined}
          onclick={closeDrawer}
        >
          <span class="nav-icon" aria-hidden="true">☷</span><span>Articles</span>
        </a>
        <a
          class="workspace-nav-link"
          href={editorHref}
          aria-current={isEditor ? "page" : undefined}
          onclick={closeDrawer}
        >
          <span class="nav-icon" aria-hidden="true">✎</span><span>Editor</span>
        </a>
        <a
          class="workspace-nav-link"
          href="/settings"
          aria-current={isSettings ? "page" : undefined}
          onclick={closeDrawer}
        >
          <span class="nav-icon" aria-hidden="true">⚙</span><span>Settings</span>
        </a>
      </div>
    </nav>

    <div class="workspace-sidebar-footer">
      <div class="local-pill"><span aria-hidden="true">●</span>Local workspace</div>
      <p class="sidebar-note">Your writing stays on this device.</p>
      <ThemeController />
    </div>
  </aside>

  <div class="workspace-main">
    <header class="workspace-topbar">
      <div class="workspace-topbar-leading">
        <button
          class="workspace-menu-button"
          type="button"
          aria-label="Open navigation"
          aria-controls="workspace-navigation"
          aria-expanded={isDrawerOpen}
          onclick={() => (isDrawerOpen = true)}
        >
          <span aria-hidden="true">☰</span>
        </button>
        <div class="workspace-heading">
          <p class="workspace-eyebrow">AI content writer</p>
          <h1>{pageTitle}</h1>
        </div>
      </div>
      <div class="workspace-topbar-actions">
        <span class="workspace-context">Local workspace</span>{#if isHome}<a
            class="primary-action"
            href="/posts/new">Open editor</a
          >{/if}
      </div>
    </header>
    <main class="workspace-content">{@render children()}</main>
  </div>
</div>
