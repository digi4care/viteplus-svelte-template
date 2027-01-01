## Objective

**Operator note:** `/goal set` accepts one objective string; it does not load a file path. Copy and paste the full contents of this file into `/goal set`, or supply this text during a `/guided-goal` interview. Stages below are phases inside this single objective string.

**Goal:** Create one complete, reviewable product-graph proposal modeling all user-visible surfaces and flows of the standalone mock at `/home/digi4care/ai-content-writer-full-prototype.html` ("Draftroom") within its observed scope — an as-built product model plus explicitly labeled derived specifications, not an implementation plan or approved product roadmap.

**Core rules:**

- **No code, architecture, or language decisions:** Preserve the user's no-code preference. Write only the modeling deliverable below. Leave implementation language, framework (including Svelte), architecture, state management, and persistence technology undecided; model product concepts and user-observable behavior, not code structure.
- **Evidence labels on every model item:** `[OBSERVED]` (cite prototype line range and function/selector, or brief browser steps and observed result), `[INFERRED]` (interpretation with a one-sentence rationale), or `[OPEN]` (logged as an `OQ-` open question — never guessed).
- **Observed mock vs. future requirements:** Never promote mock fixtures or simulations (e.g. sample capability fixtures, simulated route verification or assistant timers, local-only storage) into real backend, ACP, network, or persistence requirements. Give every requirement a `Requirement status`: `observed-mock-behavior`, `candidate-future-requirement` (requires user approval), or `open-decision` (linked to an `OQ-` item).
- **One canonical deliverable (and sole write allowed during the run):**
  `/home/digi4care/projects/ai-content-writer-svelte/docs/product-graph/draftroom-product-graph-proposal.md`
  Include these sections in order: (1) Scope, evidence conventions, and coverage summary; (2) Ontology (entities, relationships, constraints, glossary); (3) User-visible flows (happy paths plus alternate, cancel, validation, and empty paths); (4) States and events (transition tables or state machines with guards and observable outcomes); (5) Surface impacts (effects on views, panels, tabs, modals, menus, controls, focus, and status text); (6) Derived requirements (with provenance and `Requirement status`, separating observed mock behavior/simulations from candidate future requirements); (7) Derived test-scenario specifications (preconditions, action, expected outcome, linked flow/requirement IDs — specifications only, never test code or claimed existing tests); (8) Open questions (`OQ-`), mock-vs-product decision points, and review log.

**Orchestration without forced agents:**

- Use **one central orchestrator/integrator** owning the deliverable, surface/flow coverage list, and cross-flow consistency.
- **No fixed agent roster or one-agent-per-stage rule.** Work directly by default. Delegate a bounded read-only slice only when it clearly helps, and parallelize or delegate flow slices **only after initial inventory proves them independent** (no shared mutable state, selection/proposal buffers, or cross-surface side effects); otherwise run flows sequentially under the orchestrator. Subagents never write files.
- Use an **independent read-only reviewer only when available and adding real value** (checking coverage and tracing claims back to the prototype without having authored the model). Never fake an independent review.

**Stages:**

1. **Survey user-visible scope (read-only):** Identify all views, navigation, panels/tabs/drawers, dialogs/menus, and interactive controls in the prototype (e.g. Home, Articles, Editor explorer/inspector and note/proposal/assistant/block interactions, Settings clients/routes/preferences — verify and complete from source, including hidden dialogs and popovers). List user-visible surfaces and their flows, noting shared-state couplings to guide any delegation.
2. **Ontology:** Model the entities and relationships the UI exposes (such as articles, passages/blocks and notes, proposals/assistant requests, clients, routes, model/capability options, global and per-article AI settings — confirmed against source), with constraints and lifecycles labeled with provenance and evidence.
3. **Flows, states, events, and surface impacts:** Trace each user-visible flow end to end: triggers, preconditions/guards, transitions, timer/async effects, cancel/error paths, persistence (what survives reload vs. resets), and cross-surface impacts. Delegate independent flow slices only if Stage 1 proved independence; integrate shared-state effects centrally.
4. **Derive specifications:** Write `observed-mock-behavior` vs. `candidate-future-requirement` vs. `open-decision` requirements (flagging mock simulations) and matching test-scenario specifications covering happy paths, boundaries/empty states, and cancel/dismiss/focus behavior. Record unknowns as `OQ-` items.
5. **Coverage check and bounded reconciliation:** Check that every user-visible surface and flow from Stage 1 is modeled or explicitly linked to an `OQ-` item. Run an independent read-only review if it adds real value and is available; otherwise run and label an orchestrator self-check. Reconcile findings within the cap below and report coverage, open product decisions, and confirmation of unchanged code/prototype.

**Bounded review cap:** After the first complete draft, run **at most two reconciliation passes** (one review/check plus one revision each). Stop after two passes and report remaining discrepancies openly; never loop beyond this cap.

## Success criteria

1. The deliverable exists at `/home/digi4care/projects/ai-content-writer-svelte/docs/product-graph/draftroom-product-graph-proposal.md` with all eight required sections in order, in English, containing no implementation or runnable test code (brief source excerpts as citations are fine).
2. Every user-visible surface and flow found in the prototype is either modeled (with linked flows, states/transitions, and surface impacts) or explicitly dispositioned to an `OQ-` item, with a coverage summary showing none were silently dropped.
3. Every ontology item, flow, transition, and requirement carries `[OBSERVED]` (with file:line evidence), `[INFERRED]`, or `[OPEN]`, uses consistent cross-reference IDs, and every test-scenario specification links to specific requirements/flows with concrete preconditions, actions, and expected observable outcomes.
4. 100% of requirements have a `Requirement status`, mock simulations/fixtures are explicitly separated from real backend/ACP/network requirements, and no language, framework, or architecture is chosen.
5. The review log states the review mode (independent vs. self-check), reconciliation passes used (0, 1, or 2 — never more than 2), and unresolved items by `OQ-` ID; unknowns are logged rather than guessed.
6. The prototype, app code, tests, dependencies, and settings are unchanged, and no codebase index, graph database, extra files, backend/network/real ACP calls, staging, or commits were created or performed.

## Verification

Verify the model against the prototype; **do not write, run, or claim passing executable tests**.

1. **Source inspection (read-only):** Use `read` and `grep` on the prototype to inspect views/navigation (`data-view`, `id="view-`, `showView`), dialogs/menus (`role="dialog"`, modal/popover handlers), state (`var S =`), storage (`localStorage`), timers (`setTimeout`/`setInterval`), and the handlers/render functions behind each modeled flow. Trace each flow's trigger to its state change and observable UI effect, citing real line ranges for `[OBSERVED]` claims.
2. **Browser flow checks (local static mock only):** If browser automation is available, open `file:///home/digi4care/ai-content-writer-full-prototype.html` in an isolated context (no server or network setup) and walk the main user-visible flows from Stage 1 — view/sidebar navigation, article list filtering/sorting/pagination and delete confirmations, editor loading and note/proposal/assistant/menu interactions, settings client/route/preference flows and mock verification — recording observed outcomes, reload persistence where applicable, and Escape/focus behavior on dialogs. Compare against modeled transitions and log discrepancies. Never launch real commands or configure real ACP clients. If browser tooling is unavailable, do not claim it ran: rely on source where conclusive and mark remaining runtime uncertainties `[INFERRED]` or `[OPEN]` (stopping under Stop conditions if material).
3. **Coverage check (independent when valuable):** If an independent read-only reviewer adds real value and is available, have them check the deliverable against the prototype's user-visible surfaces and primary handlers for missed flows, contradicted transitions, or mock simulations promoted to real requirements, returning specific file/line-backed findings to reconcile within the cap. Otherwise perform and label a separate orchestrator self-check over Stage 1's list.
4. **No-change check:** Compare a pre/post checksum (or equivalent check) of `/home/digi4care/ai-content-writer-full-prototype.html` and confirm the deliverable is the only file created or modified in the project, with no new `.codebase-memory` index or database files.

## Boundaries

- **Sole allowed write:** `docs/product-graph/draftroom-product-graph-proposal.md` inside `/home/digi4care/projects/ai-content-writer-svelte` (and its parent directory). Do not edit this goal proposal file or leave scratch/temp files in the project.
- **Code and mock read-only:** Never modify the prototype, app code, or app tests. Do not write or run application tests, builds, linters, or formatters.
- **No dependencies or settings changes:** Do not edit `package.json`, lockfiles, configs (`svelte.config.*`, `vite.config.*`, `tsconfig*`, etc.), `.env*`, or OMP/agent settings, and do not install packages.
- **No backend, network, or real ACP:** Do not start servers, databases, or containers, invoke sample/real agent command paths, or make external network calls. Browser checks are limited to the local `file://` mock's in-page behavior.
- **No index or graph database:** Do not run `index_repository` or create a `.codebase-memory` or other code index, and do not create or populate a graph database. Existing indexes are optional read-only hints only; product semantics come from the prototype. The graph lives as tables/text (and optional Mermaid diagrams) in the deliverable.
- **No Git/tracker side effects or forced agents:** Do not stage, commit, branch, push, or mutate Beads/issues. Workers, if used, are leaf, read-only agents for genuinely independent slices — never a fixed roster.

## Stop conditions

On any stop below, leave the deliverable in its last verified state (marked `INCOMPLETE` if partial), report unresolved items and evidence by `OQ-` ID, and do not invent semantics:

1. **Material ambiguity or contradiction:** Source handlers or source-vs-browser results materially conflict on a guard, transition, persistence behavior, or cross-surface effect and cannot be resolved from the mock. Log the exact conflicting evidence and user question as `OQ-` items and stop. (Non-material unknowns go to `OQ-` without stopping.)
2. **Required tool unavailability:** Prototype read/grep access fails, or browser tooling needed for material runtime behavior that source cannot settle is unavailable. Report what was and was not verified; never fabricate observations.
3. **Review cap reached:** Two reconciliation passes after the first complete draft leave material discrepancies unresolved. Stop iterating, record the remaining discrepancies as `OQ-` items, and report them explicitly rather than claiming full resolution.
4. **Source mutation or boundary conflict:** The prototype changes on disk mid-run, or continuing would require violating a boundary (editing code/prototype, installing packages, backend/real ACP/network calls, indexing, extra file writes). Do not perform or repeat the violating action; stop and report.
5. **Normal completion:** When criteria 1–6 hold, report the deliverable path, coverage summary, review mode and passes used, confirmation of unchanged code/prototype and no index, and the `OQ-` and `candidate-future-requirement` decisions for the user.
