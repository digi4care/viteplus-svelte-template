<script lang="ts">
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const latestPost = $derived(data.posts[0]);
  const updatedAtFormat = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  function formatUpdatedAt(iso: string): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : updatedAtFormat.format(date);
  }
</script>

<svelte:head><title>Home · Draftroom</title></svelte:head>

<section class="page-wrap">
  <header class="section-heading">
    <div>
      <h2>Writing overview</h2>
      <p>A quiet snapshot of your writing workspace.</p>
    </div>
  </header>
  <section class="kpi-grid" aria-label="Writing overview">
    <article class="kpi-card">
      <span class="kpi-icon" aria-hidden="true">▤</span>
      <p>Drafts in progress</p>
      <strong>{data.draftsInProgress}</strong><small>Saved documents</small>
    </article>
    <article class="kpi-card">
      <span class="kpi-icon" aria-hidden="true">✓</span>
      <p>Ready to publish</p>
      <strong>{data.readyCount}</strong><small>Ready articles</small>
    </article>
    <article class="kpi-card">
      <span class="kpi-icon" aria-hidden="true">¶</span>
      <p>Words in saved documents</p>
      <strong>{data.totalWords.toLocaleString("en-US")}</strong><small>Across your articles</small>
    </article>
    <article class="kpi-card">
      <span class="kpi-icon" aria-hidden="true">◷</span>
      <p>Most recently updated</p>
      <strong class="kpi-date">{latestPost ? formatUpdatedAt(latestPost.updated_at) : "—"}</strong
      ><small>{latestPost?.title ?? "No saved documents"}</small>
    </article>
    <article class="kpi-card">
      <span class="kpi-icon" aria-hidden="true">◎</span>
      <p>Active routes / clients</p>
      <strong>{data.activeConfigurations}</strong><small>Configured and active</small>
    </article>
  </section>
  <div class="home-grid">
    <section class="content-panel" aria-labelledby="recent-articles-title">
      <header class="panel-heading">
        <div>
          <h3 id="recent-articles-title">Recent articles</h3>
          <p>Your latest saved writing.</p>
        </div>
        <a href="/posts">View all articles</a>
      </header>
      {#if data.posts.length}
        <div class="table-scroll">
          <table>
            <thead><tr><th>Article</th><th>Updated</th><th>Words</th></tr></thead><tbody>
              {#each data.posts.slice(0, 5) as post (post.id)}<tr
                  ><td><a href={`/posts/${post.id}`}>{post.title}</a></td><td
                    >{formatUpdatedAt(post.updated_at)}</td
                  ><td>{post.wordCount.toLocaleString("en-US")}</td></tr
                >{/each}
            </tbody>
          </table>
        </div>
      {:else}<div class="empty-state">
          <h3>No articles yet</h3>
          <p>Create a draft to start writing.</p>
          <a class="primary-action" href="/posts/new">Create a draft</a>
        </div>{/if}
    </section>
    <aside class="content-panel focus-panel">
      <header class="panel-heading">
        <div>
          <h3>Today's focus</h3>
          <p>A small, data-derived next step.</p>
        </div>
      </header>
      {#if latestPost}<p class="focus-kicker">Continue writing</p>
        <h4>{latestPost.title}</h4>
        <p>
          Pick up your most recently updated document, last saved {formatUpdatedAt(
            latestPost.updated_at,
          )}.
        </p>
        <a href={`/posts/${latestPost.id}`}>Continue last draft <span aria-hidden="true">→</span></a
        >
      {:else}<p class="focus-kicker">Start here</p>
        <h4>Create your first draft</h4>
        <p>Your focus will reflect saved articles as your workspace fills up.</p>
        <a href="/posts/new">Open editor <span aria-hidden="true">→</span></a>{/if}
    </aside>
  </div>
</section>
