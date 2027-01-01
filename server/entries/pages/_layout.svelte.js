import { a as ensure_array_like, f as attr, g as escape_html, n as attr_style, o as head, r as derived, t as attr_class } from "../../chunks/server2.js";
import { t as page } from "../../chunks/state.js";
import "../../chunks/index-server.js";
import "../../chunks/last-article.js";
// src/lib/assets/svelte.svg
var svelte_default = "data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20width='107'%20height='128'%20viewBox='0%200%20107%20128'%3e%3ctitle%3esvelte-logo%3c/title%3e%3cpath%20d='M94.157%2022.819c-10.4-14.885-30.94-19.297-45.792-9.835L22.282%2029.608A29.92%2029.92%200%200%200%208.764%2049.65a31.5%2031.5%200%200%200%203.108%2020.231%2030%2030%200%200%200-4.477%2011.183%2031.9%2031.9%200%200%200%205.448%2024.116c10.402%2014.887%2030.942%2019.297%2045.791%209.835l26.083-16.624A29.92%2029.92%200%200%200%2098.235%2078.35a31.53%2031.53%200%200%200-3.105-20.232%2030%2030%200%200%200%204.474-11.182%2031.88%2031.88%200%200%200-5.447-24.116'%20style='fill:%23ff3e00'/%3e%3cpath%20d='M45.817%20106.582a20.72%2020.72%200%200%201-22.237-8.243%2019.17%2019.17%200%200%201-3.277-14.503%2018%2018%200%200%201%20.624-2.435l.49-1.498%201.337.981a33.6%2033.6%200%200%200%2010.203%205.098l.97.294-.09.968a5.85%205.85%200%200%200%201.052%203.878%206.24%206.24%200%200%200%206.695%202.485%205.8%205.8%200%200%200%201.603-.704L69.27%2076.28a5.43%205.43%200%200%200%202.45-3.631%205.8%205.8%200%200%200-.987-4.371%206.24%206.24%200%200%200-6.698-2.487%205.7%205.7%200%200%200-1.6.704l-9.953%206.345a19%2019%200%200%201-5.296%202.326%2020.72%2020.72%200%200%201-22.237-8.243%2019.17%2019.17%200%200%201-3.277-14.502%2017.99%2017.99%200%200%201%208.13-12.052l26.081-16.623a19%2019%200%200%201%205.3-2.329%2020.72%2020.72%200%200%201%2022.237%208.243%2019.17%2019.17%200%200%201%203.277%2014.503%2018%2018%200%200%201-.624%202.435l-.49%201.498-1.337-.98a33.6%2033.6%200%200%200-10.203-5.1l-.97-.294.09-.968a5.86%205.86%200%200%200-1.052-3.878%206.24%206.24%200%200%200-6.696-2.485%205.8%205.8%200%200%200-1.602.704L37.73%2051.72a5.42%205.42%200%200%200-2.449%203.63%205.79%205.79%200%200%200%20.986%204.372%206.24%206.24%200%200%200%206.698%202.486%205.8%205.8%200%200%200%201.602-.704l9.952-6.342a19%2019%200%200%201%205.295-2.328%2020.72%2020.72%200%200%201%2022.237%208.242%2019.17%2019.17%200%200%201%203.277%2014.503%2018%2018%200%200%201-8.13%2012.053l-26.081%2016.622a19%2019%200%200%201-5.3%202.328'%20style='fill:%23fff'/%3e%3c/svg%3e";
function writeThemePreference(getStorage, mode) {
	try {
		getStorage().setItem("theme", mode);
	} catch {
		return;
	}
}
function resolveThemeMode(mode, prefersDark) {
	return mode === "system" ? prefersDark ? "dark" : "light" : mode;
}
// src/lib/components/ThemeSelector.svelte
function ThemeSelector($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { theme, options, onchange } = $$props;
		$$renderer.push(`<div class="relative inline-flex"><button type="button" aria-label="Choose color theme"${attr("aria-expanded", false)} aria-controls="theme-options" class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-text hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent"><svg data-theme-icon="system" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5"><rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="M8 21h8m-4-4v4"></path></svg> <svg data-theme-icon="light" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg> <svg data-theme-icon="dark" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5"><path d="M20.8 13.2A8.5 8.5 0 0 1 10.8 3.2a8.6 8.6 0 1 0 10 10Z"></path></svg></button> <fieldset id="theme-options"${attr("hidden", true)}${attr_class(`absolute right-0 z-50 flex max-h-[calc(100dvh-1rem)] w-40 flex-col gap-0.5 overflow-y-auto rounded-xl border border-border bg-background p-1 shadow-lg top-full mt-2`)}${attr_style("", { "max-height": void 0 })}><legend class="sr-only">Theme mode</legend> <!--[-->`);
		const each_array = ensure_array_like(options);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let option = each_array[$$index];
			$$renderer.push(`<label${attr("data-theme-option", option.value)}${attr_class(`flex cursor-pointer items-center rounded-lg px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-accent ${theme !== null && theme === option.value ? "bg-surface text-text shadow-sm" : "text-text-muted hover:text-text"}`)}><input class="sr-only" type="radio" name="theme"${attr("value", option.value)}${attr("checked", theme !== null && theme === option.value, true)}/> ${escape_html(option.label)}</label>`);
		}
		$$renderer.push(`<!--]--></fieldset></div>`);
	});
}
// src/lib/components/ThemeController.svelte
function ThemeController($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const themeOptions = [
			{
				value: "system",
				label: "System"
			},
			{
				value: "light",
				label: "Light"
			},
			{
				value: "dark",
				label: "Dark"
			}
		];
		let theme = null;
		function applyTheme(mode) {
			const resolved = resolveThemeMode(mode, false);
			document.documentElement.dataset.theme = resolved;
			document.documentElement.style.colorScheme = resolved;
			document.documentElement.dataset.themeMode = mode;
		}
		function chooseTheme(mode) {
			theme = mode;
			applyTheme(mode);
			writeThemePreference(() => window.localStorage, mode);
		}
		ThemeSelector($$renderer, {
			theme,
			options: themeOptions,
			onchange: chooseTheme
		});
	});
}
// src/lib/components/WorkspaceShell.svelte
function WorkspaceShell($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { pathname, children } = $$props;
		let isCollapsed = false;
		let isDrawerOpen = false;
		let editorHref = "/posts/new";
		const isHome = derived(() => pathname === "/");
		const isEditor = derived(() => pathname === "/posts/new" || /^\/posts\/\d+/.test(pathname));
		const isPosts = derived(() => pathname === "/posts");
		const isSettings = derived(() => pathname.startsWith("/settings"));
		const pageTitle = derived(() => isHome() ? "Home" : isEditor() ? "Editor" : isSettings() ? "Settings" : "Articles");
		$$renderer.push(`<div${attr_class("app-shell", void 0, {
			"is-collapsed": isCollapsed,
			"is-drawer-open": isDrawerOpen,
			"is-editor": isEditor()
		})}>`);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <aside class="workspace-sidebar" id="workspace-navigation" aria-label="Primary navigation"><div class="workspace-brand-row"><a class="workspace-brand" href="/"><span class="brand-mark" aria-hidden="true">▤</span><span>Draftroom</span></a> <button class="workspace-shell-button" type="button"${attr("aria-label", "Collapse navigation")} aria-controls="workspace-navigation"${attr("aria-expanded", true)}${attr("title", "Collapse navigation")}><span aria-hidden="true">${escape_html("‹")}</span></button></div> <nav aria-label="Workspace"><p class="workspace-nav-label">Workspace</p> <div class="workspace-nav-list"><a class="workspace-nav-link" href="/"${attr("aria-current", isHome() ? "page" : void 0)}><span class="nav-icon" aria-hidden="true">▦</span><span>Home</span></a> <a class="workspace-nav-link" href="/posts"${attr("aria-current", isPosts() ? "page" : void 0)}><span class="nav-icon" aria-hidden="true">☷</span><span>Articles</span></a> <a class="workspace-nav-link"${attr("href", editorHref)}${attr("aria-current", isEditor() ? "page" : void 0)}><span class="nav-icon" aria-hidden="true">✎</span><span>Editor</span></a> <a class="workspace-nav-link" href="/settings"${attr("aria-current", isSettings() ? "page" : void 0)}><span class="nav-icon" aria-hidden="true">⚙</span><span>Settings</span></a></div></nav> <div class="workspace-sidebar-footer"><div class="local-pill"><span aria-hidden="true">●</span>Local workspace</div> <p class="sidebar-note">Your writing stays on this device.</p> `);
		ThemeController($$renderer, {});
		$$renderer.push(`<!----></div></aside> <div class="workspace-main"><header class="workspace-topbar"><div class="workspace-topbar-leading"><button class="workspace-menu-button" type="button" aria-label="Open navigation" aria-controls="workspace-navigation"${attr("aria-expanded", isDrawerOpen)}><span aria-hidden="true">☰</span></button> <div class="workspace-heading"><p class="workspace-eyebrow">AI content writer</p> <h1>${escape_html(pageTitle())}</h1></div></div> <div class="workspace-topbar-actions"><span class="workspace-context">Local workspace</span>`);
		if (isHome()) $$renderer.push(`<!--[0--><a class="primary-action" href="/posts/new">Open editor</a>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></header> <main class="workspace-content">`);
		children($$renderer);
		$$renderer.push(`<!----></main></div></div>`);
	});
}
// src/routes/+layout.svelte
function _layout($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { children } = $$props;
		head("12qhfyh", $$renderer, ($$renderer) => {
			$$renderer.push(`<link rel="icon"${attr("href", svelte_default)}/>`);
		});
		WorkspaceShell($$renderer, {
			pathname: page.url.pathname,
			children: ($$renderer) => {
				children($$renderer);
				$$renderer.push(`<!---->`);
			},
			$$slots: { default: true }
		});
	});
}
export { _layout as default };

//# sourceMappingURL=_layout.svelte.js.map