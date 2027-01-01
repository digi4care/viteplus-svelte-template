import { a as ensure_array_like, f as attr, g as escape_html, h as run, o as head, r as derived } from "../../../chunks/server2.js";
import "../../../chunks/navigation.js";
import "../../../chunks/index-server.js";
import "../../../chunks/dist.js";
// src/routes/settings/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data } = $$props;
		const initialGlobals = run(() => data.globals);
		const initialClientId = run(() => data.clients[0]?.id ?? "");
		let clientName = "";
		let clientNote = "";
		let clientActive = true;
		let routeClientId = initialClientId;
		let routeName = "";
		let routeCommand = "";
		let routeArgs = "[]";
		let routeModel = "";
		let routeCapability = "";
		let routeEnvRows = [];
		let routeActive = true;
		let routeDefault = false;
		let globalTone = initialGlobals.tone;
		let globalGuidelines = initialGlobals.guidelines;
		let globalRouteId = initialGlobals.routeId ?? "";
		let globalModel = initialGlobals.model;
		let globalThinking = initialGlobals.thinking;
		let globalMode = initialGlobals.mode;
		let verification = {};
		let selectedVerification = derived(() => globalRouteId ? currentVerification(globalRouteId) : void 0);
		let editingRouteVerification = derived(() => void 0);
		let status = "";
		let busy = false;
		function signature(route) {
			const client = data.clients.find((item) => item.id === route.clientId);
			if (!client) throw new Error("Route client is unavailable.");
			return JSON.stringify({
				route,
				client: {
					id: client.id,
					name: client.name,
					note: client.note,
					active: client.active
				}
			});
		}
		function currentVerification(routeId) {
			const route = data.routes.find((item) => item.id === routeId);
			const stored = verification[routeId];
			return route && stored?.signature === signature(route) ? stored : void 0;
		}
		const TONE_PRESETS = [
			{
				label: "Warm",
				tone: "Warm and encouraging",
				guidelines: "Use plain language and concrete examples."
			},
			{
				label: "Direct",
				tone: "Direct and concise",
				guidelines: "Prefer short sentences; cut filler and hedging."
			},
			{
				label: "Formal",
				tone: "Formal and precise",
				guidelines: "Use complete sentences; avoid contractions and slang."
			},
			{
				label: "Playful",
				tone: "Playful and light",
				guidelines: "Light humour where it fits; keep claims accurate."
			}
		];
		head("1i19ct2", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>AI settings · Draftroom</title>`);
			});
		});
		$$renderer.push(`<section class="page-wrap settings-page"><header class="section-heading settings-heading"><p class="text-xs font-bold uppercase tracking-[0.16em] text-ink-faint">Workspace</p> <h2>Settings</h2> <p class="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">Configure ACP client definitions, routes, and writing defaults. Client and route invocation
      fields are stored separately; no merge behavior is applied here. Proposal generation uses the
      effective route (per-article override, then global default, then the default route) with its
      own command, arguments and environment.</p> <p class="mt-3 rounded-lg border border-line bg-paper-warm p-3 text-sm text-ink-muted"><strong class="text-ink">Verify a route to discover live capabilities.</strong> Peers that do not
      answer ACP discovery remain unverified; no sample capabilities are used.</p></header> <p class="text-sm text-ink-muted" role="status" aria-live="polite">${escape_html(status)}</p> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <section class="grid gap-6" aria-label="ACP clients and routes"><article class="settings-card rounded-xl border border-line bg-paper p-5"><h3 class="text-xl font-semibold text-ink">Clients</h3> <p class="mt-1 text-sm text-ink-muted">Client process definitions. No client is bundled or treated as a product default.</p> <ul class="mt-4 divide-y divide-line border-y border-line">`);
		const each_array_1 = ensure_array_like(data.clients);
		if (each_array_1.length !== 0) {
			$$renderer.push("<!--[-->");
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let client = each_array_1[$$index_1];
				$$renderer.push(`<li class="flex flex-wrap items-center justify-between gap-3 py-3"><div class="min-w-0"><p class="font-semibold text-ink">${escape_html(client.name)}</p> <p class="text-sm text-ink-muted">${escape_html(client.note)}${escape_html(client.note ? " · " : "")}${escape_html(client.active ? "Active" : "Inactive")}</p></div> <div class="flex gap-2"><button class="min-h-10 rounded-md border border-line px-3 text-sm text-ink">Edit</button><button class="min-h-10 rounded-md border border-line px-3 text-sm text-danger"${attr("disabled", busy, true)}>Remove</button></div></li>`);
			}
		} else $$renderer.push(`<!--[!--><li class="py-4 text-sm text-ink-muted">No clients configured.</li>`);
		$$renderer.push(`<!--]--></ul> <form class="mt-5 grid gap-3"><h4 class="font-semibold text-ink">${escape_html("Add client")}</h4> <label class="grid gap-1 text-sm text-ink">Name<input class="min-h-11 rounded-md border border-line-strong bg-paper px-3" required=""${attr("value", clientName)}/></label> <label class="grid gap-1 text-sm text-ink">Note<input class="min-h-11 rounded-md border border-line-strong bg-paper px-3"${attr("value", clientNote)}/></label> <label class="flex min-h-11 items-center gap-2 text-sm text-ink"><input type="checkbox"${attr("checked", clientActive, true)}/>Active</label> <div class="flex gap-2"><button${attr("disabled", busy, true)} class="min-h-11 rounded-md bg-accent px-4 font-semibold text-paper disabled:opacity-50">Save client</button><button type="button" class="min-h-11 rounded-md border border-line px-4 text-ink">Cancel</button></div></form></article> <article class="settings-card rounded-xl border border-line bg-paper p-5"><h3 class="text-xl font-semibold text-ink">Routes</h3> <p class="mt-1 text-sm text-ink-muted">Each route owns its command, arguments, and environment. Its client supplies identity and
        the active gate.</p> <ul class="mt-4 divide-y divide-line border-y border-line">`);
		const each_array_2 = ensure_array_like(data.routes);
		if (each_array_2.length !== 0) {
			$$renderer.push("<!--[-->");
			for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
				let route = each_array_2[$$index_2];
				$$renderer.push(`<li class="flex flex-wrap items-center justify-between gap-3 py-3"><div class="min-w-0"><p class="font-semibold text-ink">${escape_html(route.name)}${escape_html(route.isDefault ? " · Default" : "")}</p> <p class="text-sm text-ink-muted">${escape_html(route.model)} · ${escape_html(route.active ? "Active" : "Inactive")}</p></div> <div class="flex flex-wrap gap-2"><button class="min-h-10 rounded-md border border-line px-3 text-sm text-ink"${attr("disabled", verification[route.id]?.status === "pending", true)}>${escape_html(verification[route.id]?.status === "pending" ? "Verifying…" : "Verify")}</button> <button class="min-h-10 rounded-md border border-line px-3 text-sm text-ink">Edit</button><button class="min-h-10 rounded-md border border-line px-3 text-sm text-danger"${attr("disabled", busy, true)}>Remove</button></div> <p class="w-full text-sm text-ink-muted" role="status" aria-live="polite">`);
				if (currentVerification(route.id)?.status === "verified") $$renderer.push(`<!--[0-->Live ACP discovery complete.`);
				else if (currentVerification(route.id)?.status === "unverified") $$renderer.push(`<!--[1-->Unverified: ${escape_html(currentVerification(route.id)?.status === "unverified" ? currentVerification(route.id)?.message : "")}`);
				else if (currentVerification(route.id)?.status === "pending") $$renderer.push(`<!--[2-->Discovering ACP capabilities…`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></p></li>`);
			}
		} else $$renderer.push(`<!--[!--><li class="py-4 text-sm text-ink-muted">No routes configured.</li>`);
		$$renderer.push(`<!--]--></ul> `);
		if (data.clients.length > 0) {
			$$renderer.push(`<!--[0--><form class="mt-5 grid gap-3"><h4 class="font-semibold text-ink">${escape_html("Add route")}</h4> <label class="grid gap-1 text-sm text-ink">Client`);
			$$renderer.select({
				class: "min-h-11 rounded-md border border-line-strong bg-paper px-3",
				required: true,
				value: routeClientId
			}, ($$renderer) => {
				$$renderer.push(`<!--[-->`);
				const each_array_3 = ensure_array_like(data.clients);
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					let client = each_array_3[$$index_3];
					$$renderer.option({ value: client.id }, ($$renderer) => {
						$$renderer.push(`${escape_html(client.name)}`);
					});
				}
				$$renderer.push(`<!--]-->`);
			});
			$$renderer.push(`</label> <label class="grid gap-1 text-sm text-ink">Name<input class="min-h-11 rounded-md border border-line-strong bg-paper px-3" required=""${attr("value", routeName)}/></label> <label class="grid gap-1 text-sm text-ink">Command<input class="min-h-11 rounded-md border border-line-strong bg-paper px-3 font-mono" required=""${attr("value", routeCommand)}/></label> <label class="grid gap-1 text-sm text-ink">Arguments (JSON string array)<textarea class="min-h-20 rounded-md border border-line-strong bg-paper p-3 font-mono text-sm" required="">`);
			const $$body = escape_html(routeArgs);
			if ($$body) $$renderer.push(`${$$body}`);
			$$renderer.push(`</textarea></label> <label class="grid gap-1 text-sm text-ink">Model `);
			if (editingRouteVerification()?.status === "verified" && editingRouteVerification().models.length > 0) {
				$$renderer.push("<!--[0-->");
				$$renderer.select({
					class: "min-h-11 rounded-md border border-line-strong bg-paper px-3",
					required: true,
					value: routeModel
				}, ($$renderer) => {
					$$renderer.push(`<!--[-->`);
					const each_array_4 = ensure_array_like(editingRouteVerification().models);
					for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
						let model = each_array_4[$$index_4];
						$$renderer.option({ value: model }, ($$renderer) => {
							$$renderer.push(`${escape_html(model)}`);
						});
					}
					$$renderer.push(`<!--]-->`);
				});
			} else $$renderer.push(`<!--[-1--><input class="min-h-11 rounded-md border border-line-strong bg-paper px-3" required=""${attr("value", routeModel)}/> <span class="text-xs text-ink-muted">Unverified model value</span>`);
			$$renderer.push(`<!--]--></label> <label class="grid gap-1 text-sm text-ink">Capability<input class="min-h-11 rounded-md border border-line-strong bg-paper px-3"${attr("value", routeCapability)}/></label> <fieldset class="grid gap-2 rounded-lg border border-line p-3"><legend class="px-1 text-sm font-semibold text-ink">Environment variables</legend> <p class="text-xs text-ink-muted">Stored as key/value strings for this route.</p> <!--[-->`);
			const each_array_5 = ensure_array_like(routeEnvRows);
			for (let index = 0, $$length = each_array_5.length; index < $$length; index++) {
				let row = each_array_5[index];
				$$renderer.push(`<div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]"><label class="grid gap-1 text-xs text-ink-muted">Name<input class="min-h-10 rounded-md border border-line-strong bg-paper px-3 font-mono text-sm"${attr("aria-label", `Environment variable ${index + 1} name`)}${attr("value", row.key)}/></label> <label class="grid gap-1 text-xs text-ink-muted">Value<input class="min-h-10 rounded-md border border-line-strong bg-paper px-3 font-mono text-sm"${attr("aria-label", `Environment variable ${index + 1} value`)}${attr("value", row.value)}/></label> <button class="self-end rounded-md px-3 py-2 text-sm text-danger hover:bg-danger-soft" type="button"${attr("aria-label", `Remove environment variable ${index + 1}`)}>Remove</button></div>`);
			}
			$$renderer.push(`<!--]--> <button class="w-fit rounded-md border border-line px-3 py-2 text-sm text-ink hover:bg-accent-soft" type="button">Add environment variable</button></fieldset> <div class="flex flex-wrap gap-5"><label class="flex min-h-11 items-center gap-2 text-sm text-ink"><input type="checkbox"${attr("checked", routeActive, true)}/>Active</label><label class="flex min-h-11 items-center gap-2 text-sm text-ink"><input type="checkbox"${attr("checked", routeDefault, true)}/>Default route</label></div> <div class="flex gap-2"><button${attr("disabled", busy, true)} class="min-h-11 rounded-md bg-accent px-4 font-semibold text-paper disabled:opacity-50">Save route</button><button type="button" class="min-h-11 rounded-md border border-line px-4 text-ink">Cancel</button></div></form>`);
		} else $$renderer.push(`<!--[-1--><p class="mt-5 text-sm text-ink-muted">Add a client before configuring routes.</p>`);
		$$renderer.push(`<!--]--></article></section> <section class="settings-card rounded-xl border border-line bg-paper p-5" aria-labelledby="global-settings-title"><h3 id="global-settings-title" class="text-xl font-semibold text-ink">Global writing &amp; AI defaults</h3> <p class="mt-1 text-sm text-ink-muted">Saved defaults for tone, guidance, route and model settings.</p> <form class="mt-5 grid gap-4 md:grid-cols-2"><div class="flex flex-wrap items-center gap-2 md:col-span-2"><span class="text-sm text-ink">Tone presets:</span> <!--[-->`);
		const each_array_6 = ensure_array_like(TONE_PRESETS);
		for (let $$index_6 = 0, $$length = each_array_6.length; $$index_6 < $$length; $$index_6++) {
			let preset = each_array_6[$$index_6];
			$$renderer.push(`<button type="button" class="min-h-9 rounded-md border border-line px-3 text-sm text-ink">${escape_html(preset.label)}</button>`);
		}
		$$renderer.push(`<!--]--></div> <label class="grid gap-1 text-sm text-ink">Tone<textarea class="min-h-20 rounded-md border border-line-strong bg-paper p-3">`);
		const $$body_1 = escape_html(globalTone);
		if ($$body_1) $$renderer.push(`${$$body_1}`);
		$$renderer.push(`</textarea></label> <label class="grid gap-1 text-sm text-ink">Guidelines<textarea class="min-h-20 rounded-md border border-line-strong bg-paper p-3">`);
		const $$body_2 = escape_html(globalGuidelines);
		if ($$body_2) $$renderer.push(`${$$body_2}`);
		$$renderer.push(`</textarea></label> <label class="grid gap-1 text-sm text-ink">Route`);
		$$renderer.select({
			class: "min-h-11 rounded-md border border-line-strong bg-paper px-3",
			value: globalRouteId
		}, ($$renderer) => {
			$$renderer.option({ value: "" }, ($$renderer) => {
				$$renderer.push(`No route selected`);
			});
			$$renderer.push(`<!--[-->`);
			const each_array_7 = ensure_array_like(data.routes);
			for (let $$index_7 = 0, $$length = each_array_7.length; $$index_7 < $$length; $$index_7++) {
				let route = each_array_7[$$index_7];
				$$renderer.option({ value: route.id }, ($$renderer) => {
					$$renderer.push(`${escape_html(route.name)}`);
				});
			}
			$$renderer.push(`<!--]-->`);
		});
		$$renderer.push(`</label> <label class="grid gap-1 text-sm text-ink">Model `);
		if (selectedVerification()?.status === "verified" && selectedVerification().models.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.select({
				class: "min-h-11 rounded-md border border-line-strong bg-paper px-3",
				value: globalModel
			}, ($$renderer) => {
				$$renderer.push(`<!--[-->`);
				const each_array_8 = ensure_array_like(selectedVerification().models);
				for (let $$index_8 = 0, $$length = each_array_8.length; $$index_8 < $$length; $$index_8++) {
					let model = each_array_8[$$index_8];
					$$renderer.option({ value: model }, ($$renderer) => {
						$$renderer.push(`${escape_html(model)}`);
					});
				}
				$$renderer.push(`<!--]-->`);
			});
		} else $$renderer.push(`<!--[-1--><input class="min-h-11 rounded-md border border-line-strong bg-paper px-3"${attr("value", globalModel)}/> <span class="text-xs text-ink-muted">Unverified model value</span>`);
		$$renderer.push(`<!--]--></label> <label class="grid gap-1 text-sm text-ink">Thinking `);
		if (selectedVerification()?.status === "verified" && selectedVerification().thinking.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.select({
				class: "min-h-11 rounded-md border border-line-strong bg-paper px-3",
				value: globalThinking
			}, ($$renderer) => {
				$$renderer.push(`<!--[-->`);
				const each_array_9 = ensure_array_like(selectedVerification().thinking);
				for (let $$index_9 = 0, $$length = each_array_9.length; $$index_9 < $$length; $$index_9++) {
					let level = each_array_9[$$index_9];
					$$renderer.option({ value: level }, ($$renderer) => {
						$$renderer.push(`${escape_html(level)}`);
					});
				}
				$$renderer.push(`<!--]-->`);
			});
		} else $$renderer.push(`<!--[-1--><input class="min-h-11 rounded-md border border-line-strong bg-paper px-3"${attr("value", globalThinking)}/> <span class="text-xs text-ink-muted">Unverified thinking value</span>`);
		$$renderer.push(`<!--]--></label> <label class="grid gap-1 text-sm text-ink">Mode<input class="min-h-11 rounded-md border border-line-strong bg-paper px-3"${attr("value", globalMode)}/></label> <button${attr("disabled", busy, true)} class="min-h-11 w-fit rounded-md bg-accent px-4 font-semibold text-paper disabled:opacity-50">Save global settings</button></form></section></section>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map