<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { untrack } from "svelte";
  import { assert } from "assertcheck";
  import type { PageProps } from "./$types";
  import type { AiClient, AiRoute, GlobalAiSettings } from "#lib/server/db";

  let { data }: PageProps = $props();
  const initialGlobals = untrack(() => data.globals);
  const initialClientId = untrack(() => data.clients[0]?.id ?? "");
  let clientId = $state("");
  let routeId = $state("");
  let clientName = $state("");
  let clientNote = $state("");
  let clientActive = $state(true);
  let routeClientId = $state(initialClientId);
  let routeName = $state("");
  let routeCommand = $state("");
  let routeArgs = $state("[]");
  let routeModel = $state("");
  let routeCapability = $state("");
  let routeEnvRows = $state<{ key: string; value: string }[]>([]);
  let routeActive = $state(true);
  let routeDefault = $state(false);
  let globalTone = $state(initialGlobals.tone);
  let globalGuidelines = $state(initialGlobals.guidelines);
  let globalRouteId = $state(initialGlobals.routeId ?? "");
  let globalModel = $state(initialGlobals.model);
  let globalThinking = $state(initialGlobals.thinking);
  let globalMode = $state(initialGlobals.mode);
  type Verification =
    | { signature: string; status: "pending" }
    | { signature: string; status: "verified"; models: string[]; thinking: string[] }
    | { signature: string; status: "unverified"; message: string };
  let verification = $state<Record<string, Verification>>({});
  let selectedVerification = $derived(
    globalRouteId ? currentVerification(globalRouteId) : undefined,
  );
  let editingRouteVerification = $derived(routeId ? currentVerification(routeId) : undefined);
  let status = $state("");
  let busy = $state(false);

  function signature(route: AiRoute): string {
    const client = data.clients.find((item) => item.id === route.clientId);
    if (!client) throw new Error("Route client is unavailable.");
    return JSON.stringify({
      route,
      client: { id: client.id, name: client.name, note: client.note, active: client.active },
    });
  }

  function invalidateVerification(routeId?: string) {
    if (routeId) {
      const next = { ...verification };
      delete next[routeId];
      verification = next;
      return;
    }
    verification = {};
  }

  async function verifyRoute(route: AiRoute) {
    const routeSignature = signature(route);
    verification = {
      ...verification,
      [route.id]: { signature: routeSignature, status: "pending" },
    };
    try {
      const response = await fetch(`/api/routes/${encodeURIComponent(route.id)}/verify`, {
        method: "POST",
      });
      const result: unknown = await response.json();
      const pending = verification[route.id];
      if (pending?.status !== "pending" || pending.signature !== routeSignature) return;
      if (!response.ok || typeof result !== "object" || result === null || !("status" in result)) {
        throw new Error("ACP discovery could not be completed.");
      }
      if (
        "status" in result &&
        result.status === "verified" &&
        "models" in result &&
        Array.isArray(result.models)
      ) {
        const models = result.models.filter((model): model is string => typeof model === "string");
        const thinking =
          "thinking" in result && Array.isArray(result.thinking)
            ? result.thinking.filter((level): level is string => typeof level === "string")
            : [];
        verification = {
          ...verification,
          [route.id]: { signature: routeSignature, status: "verified", models, thinking },
        };
        status = `Live ACP discovery completed for ${route.name}.`;
        return;
      }
      const message =
        "message" in result && typeof result.message === "string"
          ? result.message
          : "Peer did not answer ACP discovery.";
      verification = {
        ...verification,
        [route.id]: { signature: routeSignature, status: "unverified", message },
      };
      status = `${route.name} is unverified. ${message}`;
    } catch (cause) {
      const pending = verification[route.id];
      if (pending?.status !== "pending" || pending.signature !== routeSignature) return;
      verification = {
        ...verification,
        [route.id]: {
          signature: routeSignature,
          status: "unverified",
          message: cause instanceof Error ? cause.message : "ACP discovery failed.",
        },
      };
      status = `${route.name} is unverified.`;
    }
  }

  function currentVerification(routeId: string): Verification | undefined {
    const route = data.routes.find((item) => item.id === routeId);
    const stored = verification[routeId];
    return route && stored?.signature === signature(route) ? stored : undefined;
  }

  function parseArgs(value: string): string[] {
    const parsed: unknown = JSON.parse(value);
    assert.array(parsed, "Arguments must be a JSON array.");
    assert.all(parsed, (item) => typeof item === "string", "Arguments must contain only strings.");
    return parsed;
  }

  async function send(url: string, method: string, body: unknown): Promise<void> {
    busy = true;
    status = "Saving…";
    try {
      const response = await fetch(url, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const detail =
          typeof result === "object" && result !== null && "message" in result
            ? String(result.message)
            : "Settings were not saved.";
        throw new Error(detail);
      }
      status = "Saved.";
      await invalidateAll();
    } catch (cause) {
      status = cause instanceof Error ? cause.message : "Settings could not be saved.";
    } finally {
      busy = false;
    }
  }

  function editClient(client: AiClient) {
    clientId = client.id;
    clientName = client.name;
    clientNote = client.note;
    invalidateVerification();
    clientActive = client.active;
  }

  function editRoute(route: AiRoute) {
    routeId = route.id;
    routeClientId = route.clientId;
    routeName = route.name;
    routeCommand = route.command;
    routeArgs = JSON.stringify(route.args, null, 2);
    routeModel = route.model;
    routeCapability = route.capability;
    routeEnvRows = Object.entries(route.env).map(([key, value]) => ({ key, value }));
    routeActive = route.active;
    routeDefault = route.isDefault;
  }

  function resetClient() {
    clientId = "";
    clientName = "";
    clientNote = "";
    clientActive = true;
  }

  function resetRoute() {
    routeId = "";
    routeClientId = data.clients[0]?.id ?? "";
    routeName = "";
    routeCommand = "";
    routeArgs = "[]";
    routeModel = "";
    routeCapability = "";
    routeEnvRows = [];
    routeActive = true;
    routeDefault = false;
  }

  async function saveClient(event: SubmitEvent) {
    event.preventDefault();
    invalidateVerification();
    try {
      await send(
        clientId ? `/api/clients/${encodeURIComponent(clientId)}` : "/api/clients",
        clientId ? "PUT" : "POST",
        {
          name: clientName,
          note: clientNote,
          active: clientActive,
        },
      );
      resetClient();
      if (!routeClientId && data.clients[0]) routeClientId = data.clients[0].id;
    } catch (cause) {
      status = cause instanceof Error ? cause.message : "Client input is invalid.";
    }
  }

  async function saveRoute(event: SubmitEvent) {
    event.preventDefault();
    invalidateVerification(routeId || undefined);
    try {
      const environmentRows = routeEnvRows
        .map((row) => ({ key: row.key.trim(), value: row.value }))
        .filter((row) => row.key.length > 0);
      assert.uniqueBy(environmentRows, "key", "Environment variable names must be unique.");
      const environment = Object.fromEntries(environmentRows.map((row) => [row.key, row.value]));
      await send(
        routeId ? `/api/routes/${encodeURIComponent(routeId)}` : "/api/routes",
        routeId ? "PUT" : "POST",
        {
          clientId: routeClientId,
          name: routeName,
          command: routeCommand,
          args: parseArgs(routeArgs),
          model: routeModel,
          capability: routeCapability,
          active: routeActive,
          isDefault: routeDefault,
          env: environment,
        },
      );
      resetRoute();
    } catch (cause) {
      status = cause instanceof Error ? cause.message : "Route input is invalid.";
    }
  }

  async function saveGlobals(event: SubmitEvent) {
    event.preventDefault();
    await send("/api/ai-settings", "PUT", {
      tone: globalTone,
      guidelines: globalGuidelines,
      routeId: globalRouteId || null,
      model: globalModel,
      thinking: globalThinking,
      mode: globalMode,
    } satisfies GlobalAiSettings);
  }

  type RemovalImpact = {
    routeIds: string[];
    articles: { id: number; title: string }[];
    globalRoute: boolean;
  };
  type PendingRemoval = {
    kind: "client" | "route";
    id: string;
    name: string;
    impact: RemovalImpact;
  };
  let pendingRemoval = $state<PendingRemoval | null>(null);

  const TONE_PRESETS = [
    {
      label: "Warm",
      tone: "Warm and encouraging",
      guidelines: "Use plain language and concrete examples.",
    },
    {
      label: "Direct",
      tone: "Direct and concise",
      guidelines: "Prefer short sentences; cut filler and hedging.",
    },
    {
      label: "Formal",
      tone: "Formal and precise",
      guidelines: "Use complete sentences; avoid contractions and slang.",
    },
    {
      label: "Playful",
      tone: "Playful and light",
      guidelines: "Light humour where it fits; keep claims accurate.",
    },
  ] as const;

  async function requestRemoval(kind: "client" | "route", id: string, name: string) {
    try {
      const response = await fetch(
        `/api/${kind === "client" ? "clients" : "routes"}/${encodeURIComponent(id)}/impact`,
      );
      if (!response.ok) throw new Error("Removal impact could not be loaded.");
      const impact = (await response.json()) as RemovalImpact;
      pendingRemoval = { kind, id, name, impact };
    } catch (cause) {
      status = cause instanceof Error ? cause.message : "Removal impact could not be loaded.";
    }
  }

  async function confirmRemoval() {
    if (!pendingRemoval) return;
    const { kind, id } = pendingRemoval;
    pendingRemoval = null;
    invalidateVerification();
    busy = true;
    status = "Removing…";
    try {
      const response = await fetch(
        `/api/${kind === "client" ? "clients" : "routes"}/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        },
      );
      if (!response.ok) {
        const result: unknown = await response.json().catch(() => null);
        const detail =
          typeof result === "object" && result !== null && "message" in result
            ? String(result.message)
            : "Resource could not be removed.";
        throw new Error(detail);
      }
      status = "Removed.";
      await invalidateAll();
    } catch (cause) {
      status = cause instanceof Error ? cause.message : "Resource could not be removed.";
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>AI settings · Draftroom</title></svelte:head>

<section class="page-wrap settings-page">
  <header class="section-heading settings-heading">
    <p class="text-xs font-bold uppercase tracking-[0.16em] text-ink-faint">Workspace</p>
    <h2>Settings</h2>
    <p class="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
      Configure ACP client definitions, routes, and writing defaults. Client and route invocation
      fields are stored separately; no merge behavior is applied here. Proposal generation uses the
      effective route (per-article override, then global default, then the default route) with its
      own command, arguments and environment.
    </p>
    <p class="mt-3 rounded-lg border border-line bg-paper-warm p-3 text-sm text-ink-muted">
      <strong class="text-ink">Verify a route to discover live capabilities.</strong> Peers that do not
      answer ACP discovery remain unverified; no sample capabilities are used.
    </p>
  </header>

  <p class="text-sm text-ink-muted" role="status" aria-live="polite">{status}</p>

  {#if pendingRemoval}
    <div
      class="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4"
      onclick={() => (pendingRemoval = null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Remove ${pendingRemoval.kind} ${pendingRemoval.name}`}
        class="mt-16 flex w-full max-w-md flex-col gap-3 rounded-xl border border-line bg-paper p-5"
        onclick={(event) => event.stopPropagation()}
      >
        <h3 class="text-lg font-semibold text-ink">
          Remove {pendingRemoval.kind} “{pendingRemoval.name}”?
        </h3>
        {#if pendingRemoval.impact.routeIds.length === 0}
          <p class="text-sm text-ink-muted">No routes or articles are affected.</p>
        {:else}
          <p class="text-sm text-ink-muted">
            {pendingRemoval.impact.routeIds.length} route{pendingRemoval.impact.routeIds.length ===
            1
              ? ""
              : "s"} will be removed.
          </p>
        {/if}
        {#if pendingRemoval.impact.globalRoute}
          <p class="text-sm text-ink-muted">The global default route will be cleared.</p>
        {/if}
        {#if pendingRemoval.impact.articles.length > 0}
          <p class="text-sm text-ink-muted">
            {pendingRemoval.impact.articles.length} article{pendingRemoval.impact.articles
              .length === 1
              ? ""
              : "s"} will fall back to the global default:
          </p>
          <ul class="list-disc pl-5 text-sm text-ink">
            {#each pendingRemoval.impact.articles as article (article.id)}<li>
                {article.title}
              </li>{/each}
          </ul>
        {/if}
        <div class="flex gap-2">
          <button
            type="button"
            class="min-h-10 rounded-md bg-accent px-4 font-semibold text-paper"
            disabled={busy}
            onclick={confirmRemoval}>Remove</button
          >
          <button
            type="button"
            class="min-h-10 rounded-md border border-line px-4 text-ink"
            onclick={() => (pendingRemoval = null)}>Cancel</button
          >
        </div>
      </div>
    </div>
  {/if}

  <section class="grid gap-6" aria-label="ACP clients and routes">
    <article class="settings-card rounded-xl border border-line bg-paper p-5">
      <h3 class="text-xl font-semibold text-ink">Clients</h3>
      <p class="mt-1 text-sm text-ink-muted">
        Client process definitions. No client is bundled or treated as a product default.
      </p>
      <ul class="mt-4 divide-y divide-line border-y border-line">
        {#each data.clients as client (client.id)}
          <li class="flex flex-wrap items-center justify-between gap-3 py-3">
            <div class="min-w-0">
              <p class="font-semibold text-ink">{client.name}</p>
              <p class="text-sm text-ink-muted">
                {client.note}{client.note ? " · " : ""}{client.active ? "Active" : "Inactive"}
              </p>
            </div>
            <div class="flex gap-2">
              <button
                class="min-h-10 rounded-md border border-line px-3 text-sm text-ink"
                onclick={() => editClient(client)}>Edit</button
              ><button
                class="min-h-10 rounded-md border border-line px-3 text-sm text-danger"
                disabled={busy}
                onclick={() => requestRemoval("client", client.id, client.name)}>Remove</button
              >
            </div>
          </li>
        {:else}<li class="py-4 text-sm text-ink-muted">No clients configured.</li>{/each}
      </ul>
      <form class="mt-5 grid gap-3" onsubmit={saveClient} oninput={() => invalidateVerification()}>
        <h4 class="font-semibold text-ink">{clientId ? "Edit client" : "Add client"}</h4>
        <label class="grid gap-1 text-sm text-ink"
          >Name<input
            class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
            required
            bind:value={clientName}
          /></label
        >
        <label class="grid gap-1 text-sm text-ink"
          >Note<input
            class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
            bind:value={clientNote}
          /></label
        >
        <label class="flex min-h-11 items-center gap-2 text-sm text-ink"
          ><input type="checkbox" bind:checked={clientActive} />Active</label
        >
        <div class="flex gap-2">
          <button
            disabled={busy}
            class="min-h-11 rounded-md bg-accent px-4 font-semibold text-paper disabled:opacity-50"
            >Save client</button
          ><button
            type="button"
            class="min-h-11 rounded-md border border-line px-4 text-ink"
            onclick={resetClient}>Cancel</button
          >
        </div>
      </form>
    </article>

    <article class="settings-card rounded-xl border border-line bg-paper p-5">
      <h3 class="text-xl font-semibold text-ink">Routes</h3>
      <p class="mt-1 text-sm text-ink-muted">
        Each route owns its command, arguments, and environment. Its client supplies identity and
        the active gate.
      </p>
      <ul class="mt-4 divide-y divide-line border-y border-line">
        {#each data.routes as route (route.id)}
          <li class="flex flex-wrap items-center justify-between gap-3 py-3">
            <div class="min-w-0">
              <p class="font-semibold text-ink">
                {route.name}{route.isDefault ? " · Default" : ""}
              </p>
              <p class="text-sm text-ink-muted">
                {route.model} · {route.active ? "Active" : "Inactive"}
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                class="min-h-10 rounded-md border border-line px-3 text-sm text-ink"
                disabled={verification[route.id]?.status === "pending"}
                onclick={() => verifyRoute(route)}
                >{verification[route.id]?.status === "pending" ? "Verifying…" : "Verify"}</button
              >
              <button
                class="min-h-10 rounded-md border border-line px-3 text-sm text-ink"
                onclick={() => editRoute(route)}>Edit</button
              ><button
                class="min-h-10 rounded-md border border-line px-3 text-sm text-danger"
                disabled={busy}
                onclick={() => requestRemoval("route", route.id, route.name)}>Remove</button
              >
            </div>
            <p class="w-full text-sm text-ink-muted" role="status" aria-live="polite">
              {#if currentVerification(route.id)?.status === "verified"}
                Live ACP discovery complete.
              {:else if currentVerification(route.id)?.status === "unverified"}
                Unverified: {currentVerification(route.id)?.status === "unverified"
                  ? currentVerification(route.id)?.message
                  : ""}
              {:else if currentVerification(route.id)?.status === "pending"}
                Discovering ACP capabilities…
              {/if}
            </p>
          </li>
        {:else}<li class="py-4 text-sm text-ink-muted">No routes configured.</li>{/each}
      </ul>
      {#if data.clients.length > 0}
        <form
          class="mt-5 grid gap-3"
          onsubmit={saveRoute}
          oninput={() => invalidateVerification(routeId || undefined)}
        >
          <h4 class="font-semibold text-ink">{routeId ? "Edit route" : "Add route"}</h4>
          <label class="grid gap-1 text-sm text-ink"
            >Client<select
              class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
              required
              bind:value={routeClientId}
              >{#each data.clients as client (client.id)}<option value={client.id}
                  >{client.name}</option
                >{/each}</select
            ></label
          >
          <label class="grid gap-1 text-sm text-ink"
            >Name<input
              class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
              required
              bind:value={routeName}
            /></label
          >
          <label class="grid gap-1 text-sm text-ink"
            >Command<input
              class="min-h-11 rounded-md border border-line-strong bg-paper px-3 font-mono"
              required
              bind:value={routeCommand}
            /></label
          >
          <label class="grid gap-1 text-sm text-ink"
            >Arguments (JSON string array)<textarea
              class="min-h-20 rounded-md border border-line-strong bg-paper p-3 font-mono text-sm"
              required
              bind:value={routeArgs}></textarea></label
          >
          <label class="grid gap-1 text-sm text-ink">
            Model
            {#if editingRouteVerification?.status === "verified" && editingRouteVerification.models.length > 0}
              <select
                class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
                required
                bind:value={routeModel}
              >
                {#each editingRouteVerification.models as model (model)}<option value={model}
                    >{model}</option
                  >{/each}
              </select>
            {:else}
              <input
                class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
                required
                bind:value={routeModel}
              />
              <span class="text-xs text-ink-muted">Unverified model value</span>
            {/if}
          </label>
          <label class="grid gap-1 text-sm text-ink"
            >Capability<input
              class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
              bind:value={routeCapability}
            /></label
          >
          <fieldset class="grid gap-2 rounded-lg border border-line p-3">
            <legend class="px-1 text-sm font-semibold text-ink">Environment variables</legend>
            <p class="text-xs text-ink-muted">Stored as key/value strings for this route.</p>
            {#each routeEnvRows as row, index (index)}
              <div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]">
                <label class="grid gap-1 text-xs text-ink-muted"
                  >Name<input
                    class="min-h-10 rounded-md border border-line-strong bg-paper px-3 font-mono text-sm"
                    aria-label={`Environment variable ${index + 1} name`}
                    bind:value={row.key}
                  /></label
                >
                <label class="grid gap-1 text-xs text-ink-muted"
                  >Value<input
                    class="min-h-10 rounded-md border border-line-strong bg-paper px-3 font-mono text-sm"
                    aria-label={`Environment variable ${index + 1} value`}
                    bind:value={row.value}
                  /></label
                >
                <button
                  class="self-end rounded-md px-3 py-2 text-sm text-danger hover:bg-danger-soft"
                  type="button"
                  aria-label={`Remove environment variable ${index + 1}`}
                  onclick={() => routeEnvRows.splice(index, 1)}>Remove</button
                >
              </div>
            {/each}
            <button
              class="w-fit rounded-md border border-line px-3 py-2 text-sm text-ink hover:bg-accent-soft"
              type="button"
              onclick={() => routeEnvRows.push({ key: "", value: "" })}
              >Add environment variable</button
            >
          </fieldset>
          <div class="flex flex-wrap gap-5">
            <label class="flex min-h-11 items-center gap-2 text-sm text-ink"
              ><input type="checkbox" bind:checked={routeActive} />Active</label
            ><label class="flex min-h-11 items-center gap-2 text-sm text-ink"
              ><input type="checkbox" bind:checked={routeDefault} />Default route</label
            >
          </div>
          <div class="flex gap-2">
            <button
              disabled={busy}
              class="min-h-11 rounded-md bg-accent px-4 font-semibold text-paper disabled:opacity-50"
              >Save route</button
            ><button
              type="button"
              class="min-h-11 rounded-md border border-line px-4 text-ink"
              onclick={resetRoute}>Cancel</button
            >
          </div>
        </form>
      {:else}<p class="mt-5 text-sm text-ink-muted">Add a client before configuring routes.</p>{/if}
    </article>
  </section>

  <section
    class="settings-card rounded-xl border border-line bg-paper p-5"
    aria-labelledby="global-settings-title"
  >
    <h3 id="global-settings-title" class="text-xl font-semibold text-ink">
      Global writing &amp; AI defaults
    </h3>
    <p class="mt-1 text-sm text-ink-muted">
      Saved defaults for tone, guidance, route and model settings.
    </p>
    <form class="mt-5 grid gap-4 md:grid-cols-2" onsubmit={saveGlobals}>
      <div class="flex flex-wrap items-center gap-2 md:col-span-2">
        <span class="text-sm text-ink">Tone presets:</span>
        {#each TONE_PRESETS as preset (preset.label)}
          <button
            type="button"
            class="min-h-9 rounded-md border border-line px-3 text-sm text-ink"
            onclick={() => {
              globalTone = preset.tone;
              globalGuidelines = preset.guidelines;
            }}>{preset.label}</button
          >{/each}
      </div>
      <label class="grid gap-1 text-sm text-ink"
        >Tone<textarea
          class="min-h-20 rounded-md border border-line-strong bg-paper p-3"
          bind:value={globalTone}></textarea></label
      >
      <label class="grid gap-1 text-sm text-ink"
        >Guidelines<textarea
          class="min-h-20 rounded-md border border-line-strong bg-paper p-3"
          bind:value={globalGuidelines}></textarea></label
      >
      <label class="grid gap-1 text-sm text-ink"
        >Route<select
          class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
          bind:value={globalRouteId}
          ><option value="">No route selected</option>{#each data.routes as route (route.id)}<option
              value={route.id}>{route.name}</option
            >{/each}</select
        ></label
      >
      <label class="grid gap-1 text-sm text-ink">
        Model
        {#if selectedVerification?.status === "verified" && selectedVerification.models.length > 0}
          <select
            class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
            bind:value={globalModel}
          >
            {#each selectedVerification.models as model (model)}<option value={model}
                >{model}</option
              >{/each}
          </select>
        {:else}
          <input
            class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
            bind:value={globalModel}
          />
          <span class="text-xs text-ink-muted">Unverified model value</span>
        {/if}
      </label>
      <label class="grid gap-1 text-sm text-ink">
        Thinking
        {#if selectedVerification?.status === "verified" && selectedVerification.thinking.length > 0}
          <select
            class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
            bind:value={globalThinking}
          >
            {#each selectedVerification.thinking as level (level)}<option value={level}
                >{level}</option
              >{/each}
          </select>
        {:else}
          <input
            class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
            bind:value={globalThinking}
          />
          <span class="text-xs text-ink-muted">Unverified thinking value</span>
        {/if}
      </label>
      <label class="grid gap-1 text-sm text-ink"
        >Mode<input
          class="min-h-11 rounded-md border border-line-strong bg-paper px-3"
          bind:value={globalMode}
        /></label
      >
      <button
        disabled={busy}
        class="min-h-11 w-fit rounded-md bg-accent px-4 font-semibold text-paper disabled:opacity-50"
        >Save global settings</button
      >
    </form>
  </section>
</section>
