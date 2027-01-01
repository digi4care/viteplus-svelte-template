import { a as ensure_array_like, f as attr, g as escape_html, o as head, r as derived } from "../../../chunks/server2.js";
import "../../../chunks/index-server.js";
import { t as K } from "../../../chunks/dist.js";
// src/lib/posts/library.ts
function filterLibrary(posts, filter, search) {
	const needle = search.trim().toLocaleLowerCase();
	return posts.filter((post) => (filter === "All" || post.status === filter) && post.title.toLocaleLowerCase().includes(needle));
}
function paginateLibrary(posts, page, pageSize) {
	K.integer(page, "page must be an integer");
	K.withinRange(page, 1, Number.MAX_SAFE_INTEGER, "page must be positive");
	K.includes([
		3,
		5,
		10
	], pageSize, "pageSize must be 3, 5, or 10");
	return posts.slice((page - 1) * pageSize, page * pageSize);
}
// src/routes/posts/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		let query = "";
		let filter = "All";
		let page = 1;
		let pageSize = 5;
		let selected = [];
		let deleting = null;
		let message = "";
		const statuses = [
			"Draft",
			"In review",
			"Ready"
		];
		const filteredPosts = derived(() => {
			return filterLibrary(data.posts, filter, query).sort((a, b) => {
				return -a.updated_at.localeCompare(b.updated_at);
			});
		});
		const pageCount = derived(() => Math.max(1, Math.ceil(filteredPosts().length / pageSize)));
		const visiblePosts = derived(() => paginateLibrary(filteredPosts(), page, pageSize));
		const allVisibleSelected = derived(() => visiblePosts().length > 0 && visiblePosts().every((post) => selected.includes(post.id)));
		const updatedAtFormat = new Intl.DateTimeFormat("en-US", {
			dateStyle: "medium",
			timeZone: "UTC"
		});
		function formatUpdatedAt(iso) {
			const date = new Date(iso);
			return Number.isNaN(date.getTime()) ? iso : updatedAtFormat.format(date);
		}
		head("lvfn04", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Articles · Draftroom</title>`);
			});
		});
		$$renderer.push(`<section class="page-wrap"><header class="section-heading"><div><h2>Articles</h2> <p>Your local library of saved writing.</p></div> <a class="primary-action" href="/posts/new">New article</a></header> <section class="content-panel" aria-label="Articles"><nav class="flex flex-wrap gap-2" aria-label="Filter by status"><!--[-->`);
		const each_array = ensure_array_like(["All", ...statuses]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let status = each_array[$$index];
			$$renderer.push(`<button type="button" class="rounded-full border border-border px-3 py-1.5 text-sm aria-pressed:bg-surface"${attr("aria-pressed", filter === status)}>${escape_html(status)}${escape_html(status === "All" ? ` (${data.posts.length})` : ` (${data.posts.filter((post) => post.status === status).length})`)}</button>`);
		}
		$$renderer.push(`<!--]--></nav> <div class="articles-toolbar mt-4"><label class="search-field"><span class="sr-only">Search articles</span><span aria-hidden="true">⌕</span><input type="search" placeholder="Search articles…"${attr("value", query)}/></label> <label class="sort-field">Rows per page `);
		$$renderer.select({
			value: pageSize,
			onchange: () => page = 1
		}, ($$renderer) => {
			$$renderer.option({ value: 3 }, ($$renderer) => {
				$$renderer.push(`3`);
			});
			$$renderer.option({ value: 5 }, ($$renderer) => {
				$$renderer.push(`5`);
			});
			$$renderer.option({ value: 10 }, ($$renderer) => {
				$$renderer.push(`10`);
			});
		});
		$$renderer.push(`</label></div> `);
		if (selected.length > 0) {
			$$renderer.push(`<!--[0--><div class="my-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-3" aria-label="Bulk actions"><strong>${escape_html(selected.length)} selected</strong><label class="sr-only" for="bulk-status">Set selected status</label><select id="bulk-status">`);
			$$renderer.option({ value: "" }, ($$renderer) => {
				$$renderer.push(`Set status…`);
			});
			$$renderer.push(`<!--[-->`);
			const each_array_1 = ensure_array_like(statuses);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let status = each_array_1[$$index_1];
				$$renderer.option({ value: status }, ($$renderer) => {
					$$renderer.push(`${escape_html(status)}`);
				});
			}
			$$renderer.push(`<!--]--></select> `);
			$$renderer.push(`<!--[-1--><button type="button">Delete selected</button>`);
			$$renderer.push(`<!--]--> <button type="button">Clear selection</button></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <p class="sr-only" role="status" aria-live="polite">${escape_html(message)}</p> `);
		if (visiblePosts().length) {
			$$renderer.push(`<!--[0--><div class="table-scroll"><table><thead><tr><th><input type="checkbox" aria-label="Select all visible articles"${attr("checked", allVisibleSelected(), true)}/></th><th><button type="button">Title</button></th><th><button type="button">Status</button></th><th><button type="button">Updated</button></th><th><button type="button">Words</button></th><th><span class="sr-only">Actions</span></th></tr></thead><tbody><!--[-->`);
			const each_array_2 = ensure_array_like(visiblePosts());
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let post = each_array_2[$$index_2];
				$$renderer.push(`<tr><td><input type="checkbox"${attr("aria-label", `Select ${post.title}`)}${attr("checked", selected.includes(post.id), true)}/></td><td><a class="article-title"${attr("href", `/posts/${post.id}`)}>${escape_html(post.title)}</a></td><td>${escape_html(post.status)}</td><td>${escape_html(formatUpdatedAt(post.updated_at))}</td><td>${escape_html(post.wordCount.toLocaleString("en-US"))}</td><td>`);
				if (deleting === post.id) $$renderer.push(`<!--[0--><span role="alert">Delete?</span><button type="button">Cancel</button><button type="button">Confirm</button>`);
				else $$renderer.push(`<!--[-1--><a class="row-action"${attr("href", `/posts/${post.id}`)}>Open →</a><button type="button"${attr("aria-label", `Delete ${post.title}`)}>Delete</button>`);
				$$renderer.push(`<!--]--></td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table></div> <div class="mt-4 flex items-center justify-between"><span>Showing ${escape_html((page - 1) * pageSize + 1)}–${escape_html(Math.min(page * pageSize, filteredPosts().length))} of ${escape_html(filteredPosts().length)}</span> <div><button type="button"${attr("disabled", page === 1, true)}>Previous</button><span class="px-3">Page ${escape_html(page)} of ${escape_html(pageCount())}</span><button type="button"${attr("disabled", page === pageCount(), true)}>Next</button></div></div>`);
		} else {
			$$renderer.push(`<!--[-1--><div class="empty-state"><h3>${escape_html("Nothing here yet")}</h3> <p>${escape_html("Start a draft and it will be ready here whenever you return.")}</p> `);
			$$renderer.push(`<!--[0--><a class="primary-action" href="/posts/new">Create your first draft</a>`);
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></section></section>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map