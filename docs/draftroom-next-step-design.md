# Draftroom: volgende stap na mock en KG

> **Superseded 2026-12-28:** This document's single-peer decision (silicon-omni) is replaced by the generic ACP-client design in [`acp-clients-design.md`](./acp-clients-design.md). The decision tables below are retained as historical record, not current backend requirements.

## Summary

Draftroom (AI Content Writer) wordt herbouwd als **native desktop app in Svelte via gpuix-svelte/GPUI**, in lagen, beginnend met een spike die de drie stack-risico's bewijst (ACP-spawn, SQLite, headless tests). De herbouw gebruikt het architectuur-agnostische productmodel als blauwdruk (`docs/product-graph/draftroom-product-graph-proposal.md` + `docs/product-graph/draftroom-product-graph-visual.html`), neemt de oude SvelteKit-attempt alleen als referentie voor ACP/SQLite-patronen, en beslist de 28 OQ's en 12 beslispunten alleen voor zover de actieve layer ze blokkeert; de rest wordt expliciet geparkeerd. De ACP-peer is **silicon-omni** (`omni acp`), tool-free tekstvoorstellen nu, upgrade later alleen bij een concrete reden.

## Terms

- **OQ (open question)** — Een vraag die de mock niet beantwoordt en alleen door de producteigenaar beslist kan worden. Avoid: _bug_, _todo_.
- **Beslispunt (D)** — Een beslispunt groepeert meerdere OQ's met letteropties A/B/C en staat op `undecided` tot er gekozen wordt. Avoid: _beslissing_.
- **Architectuur-agnostisch productmodel** — Model van gedrag (entities, flows, states) zonder taal-, framework- of persistence-keuzes. Avoid: _architectuur_, _specificatie_.

## Why

In de woorden van de eigenaar: de eerste SvelteKit-attempt voelde niet lekker omdat hij iets aan het maken was waarvan hij destijds niet zeker wist hoe het eruit kwam te zien. Daarom is er eerst een HTML-mock gemaakt, en daarop de kennisgraaf/productmodel. De herbouw moet dus de vorm en het gedrag uit de mock/KG nemen als vertrekpunt, in plaats van die tijdens het coderen te blijven gissen. De herbouw moet bovendien in layers/stages verlopen, waarbij elke layer iets zichtbaars oplevert dat getest en geproofd kan worden.

## Locked decisions

### Q1 — Volgorde na mock en KG

**Decision: B — Eerst herbouw-scope en stack vastleggen; alleen de OQ/D's oplossen die die scope blokkeren, de rest parkeren als later.**

| Option                                               | ux       | correct   | risk      | cost     |
| ---------------------------------------------------- | -------- | --------- | --------- | -------- |
| A — Alle 28 OQ's en 12 beslispunten eerst afronden   | poor     | good      | good      | poor     |
| **B — Scope-eerst, alleen blokkerende beslissingen** | **good** | **mixed** | **mixed** | **good** |
| C — Eerst de mock aanscherpen                        | mixed    | mixed     | mixed     | mixed    |

Rejected: A is het veiligst maar beslist ook over features die misschien nooit worden gebouwd; C schuift alle beslissingen op zonder een scope die aangeeft wat er toe doet.

### Q2 — Wat wordt er van de oude SvelteKit-attempt?

**Decision: A — Alleen referentie voor ACP-writer, accept/reject stale-check en SQLite-schema v3; UI en structuur weg.** (De gebruiker voegde eraan toe dat de ACP-client mogelijk silicon-omni zou zijn; dat werd Q3.)

| Option                                                | ux       | correct  | risk      | cost     |
| ----------------------------------------------------- | -------- | -------- | --------- | -------- |
| **A — Alleen referentie voor de bewezen harde delen** | **good** | **good** | **mixed** | **good** |
| B — Basis behouden, alleen UI vervangen               | mixed    | mixed    | poor      | mixed    |
| C — Volledig weggooien, clean slate inclusief backend | poor     | mixed    | poor      | poor     |

Rejected: B behoudt precies de structuur die de wrijving veroorzaakte; C gooit ook de bewezen ACP/SQLite-patronen weg.

### Q3 — Welke ACP-werker stuurt de herbouw?

**Decision: A — Silicon-omni als enige ACP-peer (optie 1 in de vraag).** ACP is universeel: de client praat JSON-RPC over stdio met de agent, en omni dispatcht zelf naar harness-plugins (claude-code, codex, antigravity, opencode, pi), dus de harness-keuze wordt niet gelocked. De oorspronkelijke optie C (configurabel werker) was een verkeerde framing en werd tijdens de grill gecorrigeerd.

| Option                                         | ux       | correct   | risk     | cost     |
| ---------------------------------------------- | -------- | --------- | -------- | -------- |
| **A — Silicon-omni als enige ACP-peer**        | **good** | **mixed** | **poor** | **good** |
| B — Behouden: omp acp zoals in de oude attempt | mixed    | good      | good     | mixed    |
| C — Configurabel werker via Settings           | good     | good      | mixed    | mixed    |

Rejected: B lockt de harness op omp; C voegt abstractie toe die omni al zelf heeft (harness-routing). De zwakke as van A is risk: omni is nieuw (1 star op het moment van onderzoek, bijgewerkt op 2026-12-26).

### Q4 — Bouwproces in layers/stages

**Decision (vrije tekst):** Het bouwproces verloopt in layers/stages, en elke layer/stage laat iets zien dat getest en geproofd kan worden. De volgorde van de layers wordt door de agent voorgesteld op basis van expertise (zie Q5).

Geen letteropties of ratings voor deze vraag; het was een sturingsbeslissing van de gebruiker.

### Q5 — Layer-volgorde

**Decision: A — 0 Foundations (scaffold, routing, test-harness) → 1 Core writing (Home, Articles, Editor block-model, zonder AI) → 2 Proposal loop (ACP-client, assistant naar proposal, accept/reject, stale-check) → 3 Notes en review scope/flag → 4 Settings (clients/routes/globals, sample-verificatie) → 5 Polish (Home-KPI's, import/export, undo, focus/a11y).**

| Option                                  | ux       | correct  | risk     | cost      |
| --------------------------------------- | -------- | -------- | -------- | --------- |
| **A — Voorgestelde volgorde**           | **good** | **good** | **good** | **mixed** |
| B — Proposal loop direct na Foundations | mixed    | mixed    | poor     | mixed     |
| C — Notes en persistence eerst          | mixed    | mixed    | mixed    | mixed     |

Rejected: B bouwt voorstellen op artikelen die er nog niet zijn; C zet persistence voor de editor die de data nodig heeft.

### Q6 — ACP-capaciteiten

**Decision: C — Nu tool-free tekstvoorstellen (geen fs, terminals of tool calls), upgraden zodra er een concrete reden is.**

| Option                                                             | ux       | correct  | risk      | cost     |
| ------------------------------------------------------------------ | -------- | -------- | --------- | -------- |
| A — Alleen tekstvoorstellen, tool-free                             | good     | good     | good      | good     |
| B — Volledige agent-sessie met streaming, tool calls en permissies | mixed    | poor     | poor      | poor     |
| **C — Tool-free nu, upgraden bij concrete reden**                  | **good** | **good** | **mixed** | **good** |

Rejected: A alleen is te rigide (sluit een latere upgrade mentaal uit); B opent de trust-grens en de implementatie van de volledige ACP-spec zonder dat de mock dat vraagt.

### Q8 — Persistence (OQ-28 / D-01)

**Decision: B — Duurzaam in SQLite: drafts, metadata en instellingen overleven reload.**

| Option                                                                          | ux       | correct  | risk      | cost      |
| ------------------------------------------------------------------------------- | -------- | -------- | --------- | --------- |
| A — Session-only zoals de mock                                                  | poor     | mixed    | good      | good      |
| **B — Duurzaam in SQLite**                                                      | **good** | **good** | **mixed** | **mixed** |
| C — Hybride: drafts en notes duurzaam, instellingen en voorstellen session-only | mixed    | mixed    | mixed     | mixed     |

Rejected: A verliest werk bij een reload; C houdt twee waarheidsgedragingen naast elkaar die de mock-labels ('Saved locally') alleen maar moeilijker eerlijk maken.

### Q9 — Block-types in Layer 1

**Decision: A — Core-set: paragraph, headings, quote, lists, task list, code, divider.**

| Option                                    | ux       | correct  | risk     | cost      |
| ----------------------------------------- | -------- | -------- | -------- | --------- |
| **A — Core-set**                          | **good** | **good** | **good** | **mixed** |
| B — Alle 10 mock-types meteen             | good     | mixed    | poor     | poor      |
| C — Minimaal: alleen paragraph en heading | poor     | good     | good     | good      |

Rejected: B trekt table en image card (de zwaarste types) meteen in; C bewijst te weinig van het editor-model dat de mock definieert.

### Q10 — Website of native desktop app?

**Decision: A — Native desktop via gpuix-svelte (Svelte-syntax, native GPUI-window, ACP als subprocess).**

| Option                                  | ux       | correct   | risk     | cost      |
| --------------------------------------- | -------- | --------- | -------- | --------- |
| **A — Native via gpuix-svelte**         | **good** | **mixed** | **poor** | **mixed** |
| B — Web via SvelteKit met server        | mixed    | good      | good     | mixed     |
| C — Laravel met Topcoat                 | mixed    | poor      | mixed    | mixed     |
| D — Rust met GPUI direct, zonder Svelte | good     | good      | mixed    | poor      |

Rejected: B is bewezen maar is precies het "weer een website"-risico dat de gebruiker wil vermijden; C is web-only en Topcoat is alleen CSS (ACP zou zelf in PHP moeten worden gebouwd); D verliest Svelte, de favoriete laag.

### Q12 — Spike vóór Layer 0?

**Decision: A — Ja, spike eerst met expliciete kill-criteria: `omni acp` spawnen over stdio en een tekstvoorstel terugkrijgen, een SQLite-record schrijven en teruglezen, en een headless test die faalt als iets stuk is. Pas daarna Layer 0.**

| Option                                | ux        | correct  | risk     | cost      |
| ------------------------------------- | --------- | -------- | -------- | --------- |
| **A — Spike eerst met kill-criteria** | **mixed** | **good** | **good** | **mixed** |
| B — Direct Layer 0 scaffolden         | good      | mixed    | poor     | good      |
| C — Spike alleen voor de ACP-spawn    | mixed     | mixed    | mixed    | good      |

Rejected: B bouwt Layer 1 op drie onbewezen aannames tegelijk; C laat SQLite en testbaarheid onbewezen tot Layer 1 al draait.

### Q13 — Waar leeft de herbouw?

**Decision: A — Nieuw repo; de oude attempt blijft in dit repo als referentie.**

| Option                                          | ux        | correct  | risk     | cost      |
| ----------------------------------------------- | --------- | -------- | -------- | --------- |
| **A — Nieuw repo**                              | **mixed** | **good** | **good** | **mixed** |
| B — Dit repo, in een nieuwe map                 | good      | mixed    | poor     | good      |
| C — Dit repo, oude code vervangen op een branch | mixed     | poor     | poor     | mixed     |

Rejected: B en C laten de vp/SvelteKit-laag mee-evolueren met een native gpuix-svelte-app die er niets mee deelt.

### Q14 — SQLite-schema

**Decision: A — Nieuw schema ontwerpen voor de core-set, geïnformeerd door v3 maar zonder migratiepaden.**

| Option                                 | ux       | correct  | risk      | cost      |
| -------------------------------------- | -------- | -------- | --------- | --------- |
| **A — Nieuw schema voor de core-set**  | **good** | **good** | **mixed** | **mixed** |
| B — Schema v3 overnemen en uitbreiden  | mixed    | mixed    | poor      | mixed     |
| C — Nog niet beslissen, pas in Layer 1 | good     | mixed    | mixed     | mixed     |

Rejected: B erft aannames van de oude attempt (paragraph/heading-only) en migratieblijven die hier nergens voor nodig is; C schuift een Layer-1-blokkade naar de laag zelf.

## Routine choices

- **Q7 — Twijfel over de vorm.** De gebruiker twijfelde of alles weer een website moest worden, met kandidaten Laravel + Topcoat, gpuix-svelte (favoriet) en Rust met GPUI. Dit leidde naar Q10, waar gpuix-svelte werd gekozen.
- **Q11 — Gebruikerskring.** Alleen de gebruiker zelf, op de eigen machines. Gevolg: geen code-signing, update-infrastructuur of multi-platform-distributie in de eerste layers; macOS (Apple Silicon) is het primaire platform, Windows/Linux pas als er een concrete reden voor is.

## Verified facts

- ACP is JSON-RPC over stdin/stdout; de client boot de agent als subprocess op aanvraag en de architectuur is platform-agnostisch (`https://agentclientprotocol.com/get-started/architecture.md`, `llms.txt`). Er bestaan ACP v1 en v2, een registry, en een transport- en extensibility-model.
- Zed lanceert agents generiek via `crates/agent_servers` (`acp` transport, `custom.rs`) met de workspace-crate `agent-client-protocol` — geen lock-in op één agent.
- Silicon-omni is een single-binary Rust ACP-native orchestrator: `omni acp` is de northbound ACP-server, met een southbound ACP-client naar out-of-process harness-plugins (`claude-code`, `codex`, `antigravity`, `opencode`, `pi`), canoniek 4-key model-adres (`family / name / version / effort`), en een lokale daemon op `http://127.0.0.1:4242`.
- gpuix-svelte is een Svelte 5 custom renderer voor GPUI (het framework achter Zed, 8936 stars), met prebuilt npm-binaries voor macOS Apple Silicon, Windows (x64/arm64) en Linux (x64), hot reload, en headless tests op macOS/Windows (Linux heeft geen headless renderer). Repo: 628 stars, MIT, laatste release v0.6.0 op 2026-11-18, actief bijgewerkt (push op 2026-12-25). GPUI prebuilt binaries vereisen op Linux `libxcb`/`libxkbcommon` en op GPU-loze machines een software-Vulkan-driver.
- Topcoat is alleen een CSS-framework voor web-apps (4233 stars).
- De oude attempt spuwde `omp acp` aan met JSON-RPC `protocolVersion: 1` (`src/lib/server/ai/proposal-writer.ts`) en gebruikte `node:sqlite` met schema v3 (alleen `paragraph` en `heading`, `src/lib/server/db.ts`).
- Het productmodel (`docs/product-graph/draftroom-product-graph-proposal.md`) bevat 348 nodes en 839 edges in de visualisatie: 28 surfaces, 109 flows, 84 requirements, 40 test-specifications, 28 OQ's, 12 beslispunten, 16 entities, 8 state machines, 8 handoffs en 15 constraints.

## Risks

- **gpuix-svelte is jong** (v0.6, vier maanden oud, één hoofdontwikkelaar zichtbaar). De spike (Q12) is de poort: faalt hij op spawn, SQLite of headless tests, dan stopt de native-route voordat Layer 1 er iets op bouwt.
- **Silicon-omni is nieuw** (1 star op het moment van onderzoek). De ACP-peer-keuze is herhaalbaar (omni is zelf ACP), maar de spike moet ook bewijzen dat omni een tool-free tekstvoorstel stabiel teruggeeft.
- **Linux-testbaarheid ontbreekt headless.** Dat is acceptabel zolang alleen de eigenaar op macOS werkt (Q11), maar blokkeert Linux als primair platform zonder een echte window te draaien.
- **Geparkeerde OQ/D's kunnen terugkomen** zodra de scope groeit (Q1, B). Ze zijn daarom hieronder expliciet geparkeerd met heropeningsvoorwaarden, niet vergeten.
- **Mock-labels over persistence** ('Saved locally') moeten eerlijk worden herformuleerd nu opslag duurzaam is (Q8).

## Deferred

Geparkeerd volgens Q1 (B) — alleen beslissen zodra de layer die ze raakt start:

- **D-01 / OQ-28 (persistence-scope)** — grotendeels beslist door Q8 (duurzaam SQLite); de precieze grens voor instellingen en voorstellen heropenen in Layer 1.
- **D-03 (notes: cardinality, anchor survival, Accept-integriteit)** — heropenen in Layer 3.
- **D-02 (tone/guidelines per artikel)** — heropenen in Layer 2 of 4, afhankelijk van of tone in de proposal-input hoort.
- **D-05 (commit-semantiek AI-instellingen, modelveld)** — heropenen in Layer 4.
- **D-07 (scope/proposal-cardinaliteit, zichtbaarheid, formatting-fidelity)** — heropenen in Layer 2.
- **D-06 (client/route-lifecycle en sample-verificatie)** — heropenen in Layer 4.
- **D-08 (focus/Escape-consistentie)** — heropenen in Layer 5.
- **D-09 (undo, empty document)** — heropenen in Layer 5.
- **D-10 (Import/Export)** — heropenen in Layer 5.
- **D-11 (Home-KPI's, recent-volgorde, seed-consistentie)** — heropenen in Layer 5.
- **D-12 (productboundary non-goals)** — heropenen bij de eerste uitbreiding buiten de huidige scope.
- **ACP-upgrade van tool-free naar volledige agent-sessie (Q6)** — heropenen alleen bij een concrete reden; tot dan geen tool calls, filesystem of terminals.

## Open threads

Geen onbesliste discussiepunten. De correctie in Q3 (ACP is universeel; de oorspronkelijke optie C was een verkeerde framing) is vastgelegd in de thread van Q3 en leidde tot de herformulering in Q6. Alle 14 vragen zijn beantwoord; de boom is volledig doorlopen.
