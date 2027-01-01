<script lang="ts">
  import { tick } from "svelte";
  import type { PageProps } from "./$types";
  import type { PostStatus } from "#lib/server/db";
  import { filterLibrary, paginateLibrary, toggleVisibleSelection } from "#lib/posts/library";
  let { data }: PageProps = $props();
  let query = $state("");
  let filter = $state<"All" | PostStatus>("All");
  let sortBy = $state<"title" | "status" | "updated" | "words">("updated");
  let direction = $state<"asc" | "desc">("desc");
  let page = $state(1);
  let pageSize = $state(5);
  let selected = $state<number[]>([]);
  let deleting = $state<number | "bulk" | null>(null);
  let busy = $state(false);
  let message = $state("");
  let deleteReturnFocus = $state<HTMLElement | null>(null);
  async function cancelDelete() {
    deleting = null;
    await tick();
    deleteReturnFocus?.focus();
  }
  const statuses: PostStatus[] = ["Draft", "In review", "Ready"];
  const filteredPosts = $derived.by(() => {
    return filterLibrary(data.posts, filter, query).sort((a, b) => {
      const comparison =
        sortBy === "title"
          ? a.title.localeCompare(b.title)
          : sortBy === "status"
            ? a.status.localeCompare(b.status)
            : sortBy === "words"
              ? a.wordCount - b.wordCount
              : a.updated_at.localeCompare(b.updated_at);
      return direction === "asc" ? comparison : -comparison;
    });
  });
  const pageCount = $derived(Math.max(1, Math.ceil(filteredPosts.length / pageSize)));
  const visiblePosts = $derived(paginateLibrary(filteredPosts, page, pageSize));
  const allVisibleSelected = $derived(
    visiblePosts.length > 0 && visiblePosts.every((post) => selected.includes(post.id)),
  );
  const updatedAtFormat = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  function formatUpdatedAt(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : updatedAtFormat.format(date);
  }
  function sort(value: typeof sortBy) {
    if (sortBy === value) direction = direction === "asc" ? "desc" : "asc";
    else {
      sortBy = value;
      direction = value === "title" || value === "status" ? "asc" : "desc";
    }
  }
  function toggleVisible() {
    selected = toggleVisibleSelection(
      selected,
      visiblePosts.map((post) => post.id),
    );
  }
  async function act(action: "status" | "delete", status?: PostStatus) {
    if (selected.length === 0 || busy) return;
    busy = true;
    try {
      const response = await fetch("/posts/actions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, ids: selected, status }),
      });
      if (!response.ok) throw new Error("Articles could not be updated.");
      selected = [];
      deleting = null;
      message = action === "delete" ? "Articles deleted." : `Articles set to ${status}.`;
      location.reload();
    } catch (cause) {
      message = cause instanceof Error ? cause.message : "Action failed.";
    } finally {
      busy = false;
    }
  }
  async function deleteOne(id: number) {
    if (busy) return;
    busy = true;
    try {
      const response = await fetch(`/posts/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Article could not be deleted.");
      location.reload();
    } catch (cause) {
      message = cause instanceof Error ? cause.message : "Delete failed.";
    } finally {
      busy = false;
      deleting = null;
    }
  }
</script>

<svelte:head><title>Articles · Draftroom</title></svelte:head>
<section class="page-wrap">
  <header class="section-heading">
    <div>
      <h2>Articles</h2>
      <p>Your local library of saved writing.</p>
    </div>
    <a class="primary-action" href="/posts/new">New article</a>
  </header>
  <section class="content-panel" aria-label="Articles">
    <nav class="flex flex-wrap gap-2" aria-label="Filter by status">
      {#each ["All", ...statuses] as status (status)}<button
          type="button"
          class="rounded-full border border-border px-3 py-1.5 text-sm aria-pressed:bg-surface"
          aria-pressed={filter === status}
          onclick={() => {
            filter = status as typeof filter;
            page = 1;
          }}
          >{status}{status === "All"
            ? ` (${data.posts.length})`
            : ` (${data.posts.filter((post) => post.status === status).length})`}</button
        >{/each}
    </nav>
    <div class="articles-toolbar mt-4">
      <label class="search-field"
        ><span class="sr-only">Search articles</span><span aria-hidden="true">⌕</span><input
          type="search"
          placeholder="Search articles…"
          bind:value={query}
          oninput={() => (page = 1)}
        /></label
      >
      <label class="sort-field"
        >Rows per page <select bind:value={pageSize} onchange={() => (page = 1)}
          ><option value={3}>3</option><option value={5}>5</option><option value={10}>10</option
          ></select
        ></label
      >
    </div>
    {#if selected.length > 0}<div
        class="my-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-3"
        aria-label="Bulk actions"
      >
        <strong>{selected.length} selected</strong><label class="sr-only" for="bulk-status"
          >Set selected status</label
        ><select
          id="bulk-status"
          onchange={(event) => {
            const status = event.currentTarget.value as PostStatus;
            if (statuses.includes(status)) void act("status", status);
          }}
          ><option value="">Set status…</option>{#each statuses as status (status)}<option
              value={status}>{status}</option
            >{/each}</select
        >
        {#if deleting === "bulk"}<span role="alert">Delete {selected.length} articles?</span><button
            type="button"
            onclick={() => void cancelDelete()}>Cancel</button
          ><button type="button" disabled={busy} onclick={() => void act("delete")}
            >Confirm delete</button
          >{:else}<button
            type="button"
            onclick={(event) => {
              deleteReturnFocus = event.currentTarget;
              deleting = "bulk";
            }}>Delete selected</button
          >{/if}
        <button type="button" onclick={() => (selected = [])}>Clear selection</button>
      </div>{/if}
    <p class="sr-only" role="status" aria-live="polite">{message}</p>
    {#if visiblePosts.length}<div class="table-scroll">
        <table>
          <thead
            ><tr
              ><th
                ><input
                  type="checkbox"
                  aria-label="Select all visible articles"
                  checked={allVisibleSelected}
                  onchange={toggleVisible}
                /></th
              ><th><button type="button" onclick={() => sort("title")}>Title</button></th><th
                ><button type="button" onclick={() => sort("status")}>Status</button></th
              ><th><button type="button" onclick={() => sort("updated")}>Updated</button></th><th
                ><button type="button" onclick={() => sort("words")}>Words</button></th
              ><th><span class="sr-only">Actions</span></th></tr
            ></thead
          ><tbody>
            {#each visiblePosts as post (post.id)}<tr
                ><td
                  ><input
                    type="checkbox"
                    aria-label={`Select ${post.title}`}
                    checked={selected.includes(post.id)}
                    onchange={() =>
                      (selected = selected.includes(post.id)
                        ? selected.filter((id) => id !== post.id)
                        : [...selected, post.id])}
                  /></td
                ><td><a class="article-title" href={`/posts/${post.id}`}>{post.title}</a></td><td
                  >{post.status}</td
                ><td>{formatUpdatedAt(post.updated_at)}</td><td
                  >{post.wordCount.toLocaleString("en-US")}</td
                ><td
                  >{#if deleting === post.id}<span role="alert">Delete?</span><button
                      type="button"
                      onclick={() => void cancelDelete()}>Cancel</button
                    ><button type="button" onclick={() => void deleteOne(post.id)}>Confirm</button
                    >{:else}<a class="row-action" href={`/posts/${post.id}`}>Open →</a><button
                      type="button"
                      aria-label={`Delete ${post.title}`}
                      onclick={(event) => {
                        deleteReturnFocus = event.currentTarget;
                        deleting = post.id;
                      }}>Delete</button
                    >{/if}</td
                ></tr
              >{/each}
          </tbody>
        </table>
      </div>
      <div class="mt-4 flex items-center justify-between">
        <span
          >Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredPosts.length)} of {filteredPosts.length}</span
        >
        <div>
          <button type="button" disabled={page === 1} onclick={() => page--}>Previous</button><span
            class="px-3">Page {page} of {pageCount}</span
          ><button type="button" disabled={page === pageCount} onclick={() => page++}>Next</button>
        </div>
      </div>{:else}<div class="empty-state">
        <h3>{query || filter !== "All" ? "No matching articles" : "Nothing here yet"}</h3>
        <p>
          {query || filter !== "All"
            ? "Try a different search or status."
            : "Start a draft and it will be ready here whenever you return."}
        </p>
        {#if !query && filter === "All"}<a class="primary-action" href="/posts/new"
            >Create your first draft</a
          >{/if}
      </div>{/if}
  </section>
</section>
