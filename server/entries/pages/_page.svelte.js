import { a as ensure_array_like, f as attr, g as escape_html, o as head, r as derived } from "../../chunks/server2.js";
// src/routes/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const latestPost = derived(() => data.posts[0]);
		const updatedAtFormat = new Intl.DateTimeFormat("en-US", {
			dateStyle: "medium",
			timeZone: "UTC"
		});
		function formatUpdatedAt(iso) {
			const date = new Date(iso);
			return Number.isNaN(date.getTime()) ? iso : updatedAtFormat.format(date);
		}
		head("1uha8ag", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Home · Draftroom</title>`);
			});
		});
		$$renderer.push(`<section class="page-wrap"><header class="section-heading"><div><h2>Writing overview</h2> <p>A quiet snapshot of your writing workspace.</p></div></header> <section class="kpi-grid" aria-label="Writing overview"><article class="kpi-card"><span class="kpi-icon" aria-hidden="true">▤</span> <p>Drafts in progress</p> <strong>${escape_html(data.draftsInProgress)}</strong><small>Saved documents</small></article> <article class="kpi-card"><span class="kpi-icon" aria-hidden="true">✓</span> <p>Ready to publish</p> <strong>${escape_html(data.readyCount)}</strong><small>Ready articles</small></article> <article class="kpi-card"><span class="kpi-icon" aria-hidden="true">¶</span> <p>Words in saved documents</p> <strong>${escape_html(data.totalWords.toLocaleString("en-US"))}</strong><small>Across your articles</small></article> <article class="kpi-card"><span class="kpi-icon" aria-hidden="true">◷</span> <p>Most recently updated</p> <strong class="kpi-date">${escape_html(latestPost() ? formatUpdatedAt(latestPost().updated_at) : "—")}</strong><small>${escape_html(latestPost()?.title ?? "No saved documents")}</small></article> <article class="kpi-card"><span class="kpi-icon" aria-hidden="true">◎</span> <p>Active routes / clients</p> <strong>${escape_html(data.activeConfigurations)}</strong><small>Configured and active</small></article></section> <div class="home-grid"><section class="content-panel" aria-labelledby="recent-articles-title"><header class="panel-heading"><div><h3 id="recent-articles-title">Recent articles</h3> <p>Your latest saved writing.</p></div> <a href="/posts">View all articles</a></header> `);
		if (data.posts.length) {
			$$renderer.push(`<!--[0--><div class="table-scroll"><table><thead><tr><th>Article</th><th>Updated</th><th>Words</th></tr></thead><tbody><!--[-->`);
			const each_array = ensure_array_like(data.posts.slice(0, 5));
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let post = each_array[$$index];
				$$renderer.push(`<tr><td><a${attr("href", `/posts/${post.id}`)}>${escape_html(post.title)}</a></td><td>${escape_html(formatUpdatedAt(post.updated_at))}</td><td>${escape_html(post.wordCount.toLocaleString("en-US"))}</td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table></div>`);
		} else $$renderer.push(`<!--[-1--><div class="empty-state"><h3>No articles yet</h3> <p>Create a draft to start writing.</p> <a class="primary-action" href="/posts/new">Create a draft</a></div>`);
		$$renderer.push(`<!--]--></section> <aside class="content-panel focus-panel"><header class="panel-heading"><div><h3>Today's focus</h3> <p>A small, data-derived next step.</p></div></header> `);
		if (latestPost()) $$renderer.push(`<!--[0--><p class="focus-kicker">Continue writing</p> <h4>${escape_html(latestPost().title)}</h4> <p>Pick up your most recently updated document, last saved ${escape_html(formatUpdatedAt(latestPost().updated_at))}.</p> <a${attr("href", `/posts/${latestPost().id}`)}>Continue last draft <span aria-hidden="true">→</span></a>`);
		else $$renderer.push(`<!--[-1--><p class="focus-kicker">Start here</p> <h4>Create your first draft</h4> <p>Your focus will reflect saved articles as your workspace fills up.</p> <a href="/posts/new">Open editor <span aria-hidden="true">→</span></a>`);
		$$renderer.push(`<!--]--></aside></div></section>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map