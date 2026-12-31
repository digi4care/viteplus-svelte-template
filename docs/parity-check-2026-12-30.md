# Parity check and plan — Draftroom vs the full prototype mock

Date: 2026-12-30. Status: **plan only — no implementation, no beads yet.**
Baseline revision: `main` @ `09c02bf` ("feat: mock-faithful Draftroom port
with generic ACP clients"), clean working tree.

## 1. Summary

The mock (`docs/ai-content-writer-full-prototype.html`, 18,571 lines) is a
single-file visual prototype: four SPA views, a rich `contenteditable`
canvas, session-only state, and simulated AI. The current app is a
SvelteKit + SQLite implementation that is **durably better where it exists**
(versioned autosave, durable notes/settings, real ACP discovery) but
**structurally narrower**: block textareas instead of a rich canvas, no
passage selection, no assistant modal, no table/image/inline formatting, and
a layout that only approximates the mock's three-pane editor. This document
records the split parity check (technical, then layout/responsive) and a
five-iteration plan to close the gaps, in dependency order, with acceptance
criteria and verification oracles. Parity does **not** mean copying the
mock: fixtures, timers, sample models and session-only behaviour are
mock-only and must be replaced, not ported (see §2 and §7).

## 2. Scope, sources, and limits

**Sources read for this check.** `docs/ai-content-writer-full-prototype.html`
(static: HTML structure, CSS breakpoints, JS function inventory),
`docs/product-graph/draftroom-product-graph-proposal.md` (§1.3–1.4, §8.1–8.2),
`docs/acp-clients-design.md`, `docs/traceability-2026-12-28.md`, `CHANGELOG.md`,
`AGENTS.md`, `package.json`, `vite.config.ts`, `playwright.config.ts`,
`src/app.css`, `src/routes/+layout.svelte`, `src/lib/components/WorkspaceShell.svelte`,
`src/routes/+page.svelte`, `src/routes/posts/+page.svelte`,
`src/routes/posts/[postId=integer]/+page.svelte` (2,534 lines),
`src/routes/settings/+page.svelte`, `src/lib/server/db.ts`,
`src/lib/server/ai/proposal-writer.ts`, `src/lib/server/ai/proposal-service.ts`,
`src/lib/server/acp-discovery.ts`, `src/routes/posts/[postId=integer]/proposal/+server.ts`,
`src/lib/components/editor/{editor-panels,command-menu,review-scope}.ts`.

**Governing sources of truth.** Behaviour: the product graph (28 surfaces
`S-…`, 109 flows `F-…`, 84 requirements `REQ-…`, 28 open questions `OQ-…`,
12 undecided decision points `D-…`). Backend: `docs/acp-clients-design.md`
(ACP as universal protocol; `omp` is the current implementation peer only).
Mock = visual example only.

**Limits.** No browser run of the mock was performed for this check (the
product graph's browser evidence is limited to the spot-checks it records in
its §1.6). The mock was analysed statically. The E2E suite was **not** run
this session: a pre-existing `vp dev` process on `:5174` (PID 23070) held
the Vite command lock, so Playwright's `webServer` could not start; that
process was left untouched. Unit and static checks below were observed.

### Baseline evidence (observed 2026-12-30)

| Check                            | Result                                                                   |
| -------------------------------- | ------------------------------------------------------------------------ |
| `vp test --run`                  | ✅ 22 test files, 56 tests passed                                        |
| `vp check`                       | ✅ all 126 files formatted; no lint/type errors in 66 files              |
| `vp run test:e2e`                | ❌ blocked by the pre-existing dev-server lock (above); **not evidence** |
| `br ready --json` / coordination | 34 beads, all closed; 0 open, 0 ready                                    |

## 3. Technical parity matrix (all 28 surfaces)

Status key: **Present** (behaviour matches or exceeds the mock) ·
**Partial** (surface exists, behaviour materially narrower) ·
**Missing** · **Divergent-intentional** (deliberately different, per a
decided design; verify rather than "fix").

| Surface(s)                       | Status                          | Evidence                                                                                                                                                                                                                                                                                                            |
| -------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `S-GLOBAL-NAV`                   | Partial                         | Sidebar + topbar + ≤900 px drawer present (`WorkspaceShell.svelte`). But the "Editor" nav link points to `/posts`, not an editor (`WorkspaceShell.svelte:76-85`).                                                                                                                                                   |
| `S-FEEDBACK-LAYERS`              | Partial                         | `aria-live` status messages, scrim, Escape-to-close present in shell and modals; toast layer and overlay focus/dismissal consistency not implemented as a system (`OQ-25`, `D-08`).                                                                                                                                 |
| `S-HOME`                         | Present (divergent-intentional) | Real persisted data, KPIs, recent articles, continue-last-draft (`src/routes/+page.svelte`). Five KPI cards vs mock's four — decided as real-data scope in `acp-clients-design.md` (Home overview, 2026-12-29); confirm the exact card set (see §7).                                                                |
| `S-LIBRARY`                      | Present                         | Search, status filter, sort, pagination, row/bulk selection, delete confirmations (`src/routes/posts/+page.svelte:24-96`).                                                                                                                                                                                          |
| `S-ED-SHELL`                     | Partial                         | Explorer/Inspector toggles, copy markdown/rendered, options menu present. No import/export (mock: stubs only — see `D-10`). Panels not sticky (§4).                                                                                                                                                                 |
| `S-EXPL-INSERT`                  | Partial                         | 8 insert commands (paragraph, heading, quote, list, ordered-list, task-list, code, divider) vs mock's 10 GFM tiles + H1–H6 buttons + inline chips + link row (`+page.svelte` insertCommands).                                                                                                                       |
| `S-EXPL-LIST` / `S-EXPL-OUTLINE` | Present                         | List view and outline jump-to-block implemented in the overview tabs.                                                                                                                                                                                                                                               |
| `S-ED-CANVAS`                    | **Missing as designed**         | Mock: `contenteditable` canvas rendering markdown blocks with gutter insert/handle. App: per-block `<textarea>` + type `<select>`. Block union in `db.ts:8-45` has no **table** and no **image**; no inline formatting (bold/italic/strike/code/link/colours) — explicitly deferred in `CHANGELOG.md` (Unreleased). |
| `S-BLOCK-TOOLBAR`                | Partial                         | Block actions menu (convert/move/delete), drag reorder via `@horuse/svelte-dnd`, heading type select. No align menu, no inline-format or link bar, no "Ask AI about selection" from the toolbar.                                                                                                                    |
| `S-INS-POP`                      | Partial                         | Insert menu exists (gutter/topbar), limited to the 8 commands; no heading-level picker or catalog footer.                                                                                                                                                                                                           |
| `S-BLOCK-MENU`                   | Partial                         | Turn-into/move/delete present; no 12-item radio menu with move-state disabling as in the mock.                                                                                                                                                                                                                      |
| `S-SLASH-MENU`                   | Partial                         | Slash picker present, filtered to the 8 insert commands; no emoji command, no 32-char query cap / `aria-activedescendant` parity verified.                                                                                                                                                                          |
| `S-SEL-BAR`                      | **Missing**                     | No floating selection toolbar; no text/background colour menus. `text-color`/`background-color` hits in `src/`: 0.                                                                                                                                                                                                  |
| `S-EMOJI-PICKER`                 | **Missing**                     | `emoji` hits in `src/`: 0.                                                                                                                                                                                                                                                                                          |
| `S-CONTEXT-MENU`                 | **Missing**                     | No custom context menu (clipboard, formats, Ask AI, block actions).                                                                                                                                                                                                                                                 |
| `S-NOTE-ANCHOR`                  | Partial                         | Per-block notes, durable in SQLite (`notes` table, `db.ts:384-393`), note modal with dirty-close retention. No passage `<mark>` anchor or balloon; notes attach to blocks, not ranges.                                                                                                                              |
| `S-MOD-NOTE`                     | Present (divergent-intentional) | Modal behaviour (validation, Cancel vs dirty-close, focus return) implemented; persistence is SQLite, not `localStorage` (`OQ-28`/`D-01` decided for notes).                                                                                                                                                        |
| `S-REVIEW-SCOPE`                 | Partial                         | Scope = block checkboxes (`selectedBlockIds`, `flaggedBlockIds`). No character-range selection, safe-range/fingerprint rules, flag `<mark>` rendering, or ≥3-char rule (`D-04`, `D-07`).                                                                                                                            |
| `S-PROPOSAL`                     | Present                         | Inert proposal, current/proposed per block, stale detection, version- and scope-validated accept, reject discards (`proposal-service.ts`, `proposal/accept/+server.ts`). Scope is block-level, not passage-level.                                                                                                   |
| `S-INSP-META`                    | Present                         | Title/status/date editing (bumps `updated_at` when changed, `db.ts:455-477`), inline delete confirmation.                                                                                                                                                                                                           |
| `S-INSP-TONE` / `S-MOD-TONE`     | Partial                         | Per-article tone/guidelines stored durably (schema v5) with modal. Tone is free text, not the mock's 5 presets; values are **not yet passed into proposal prompts** (no `tone`/`guidelines` in `proposal-writer.ts`) — `D-02`/`OQ-01` partly open.                                                                  |
| `S-INSP-AI`                      | Partial                         | Route/model/thinking/mode + override, staged until Save. Model/thinking/mode are free-text inputs, not verified capability `<select>`s; no effective-settings state.                                                                                                                                                |
| `S-SET-CLIENTS`                  | Present                         | CRUD, identity/note/active only, matching the decided ACP model.                                                                                                                                                                                                                                                    |
| `S-SET-ROUTES`                   | Present (verification decided)  | CRUD, env rows, live ACP `initialize` + `session/new` verification with explicit `unverified` fallback (`acp-discovery.ts`). `OQ-06`/`OQ-07`/`OQ-19` decided 2026-12-29.                                                                                                                                            |
| `S-SET-GLOBALS`                  | Partial                         | Global tone/guidelines + AI defaults with Save. Global AI selects are staged via the form; model consistency with assistant preview is moot until `S-MOD-AI` exists (`OQ-04`, `OQ-05`).                                                                                                                             |
| `S-MOD-AI` (assistant)           | **Missing**                     | No assistant modal at all (`assistant` hits in `src/`: 0). Proposal generation hardcodes `createAcpProposalWriter()` with no route/client (`proposal/+server.ts:7`), ignoring Settings selections — explicitly disclosed in `src/routes/settings/+page.svelte:293`.                                                 |

**Cross-cutting technical gaps.** No undo/redo (`D-09`/`OQ-17`); no
paste handling; proposal-writer is the only ACP consumer, so the
settings cascade (`acp-clients-design.md`: global → per-article override)
does not reach execution. Editor behaviour is tested mostly through
headless helpers (`command-menu.ts`, `editor-panels.ts`, `review-scope.ts`),
not rendered-component tests; no live-peer E2E evidence exists.

## 4. Layout / responsive parity

Mock breakpoints (static CSS): global nav `≤900px` (drawer), editor panels
`≥1360px` inline / below as drawers, editor topbar wrap `≤1360px`, KPI
`repeat(4)` → 2 columns `≤1180px`, plus `1100/900/760/640/420px` refinements.
Editor layout: `grid-template-columns: 264px minmax(0, 1fr) 324px; gap: 18px`;
panels `position: sticky; top: 82px; max-height: calc(100dvh - 102px)`.

| Aspect              | Mock                                                        | Current app                                                                                 | Gap                                                                                                                               |
| ------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Editor ≥1360px      | 264px / 1fr / 324px, sticky panels                          | `16rem / minmax(32rem,1fr) / 20rem` (`+page.svelte` grid)                                   | Widths close; **panels not sticky**, no max-height — long inspectors push the page instead of scrolling in place                  |
| Editor <1360px      | Drawers, scrim, scroll-lock, focus trap, one open at a time | Fixed `w-80` drawers + scrim                                                                | `toggleEditorDrawer` only toggles state; no focus trap or scroll-lock; mobile panel buttons only appear `≤700px` (`app.css:1042`) |
| Editor topbar       | Wraps at ≤1360 (centre on own row), ≤900                    | Grid, wraps ≤1050/≤700; first copy button hidden ≤1050                                      | Different breakpoints and behaviour                                                                                               |
| Home KPI grid       | 4 cards → 2 at ≤1180px                                      | 5 cards; 2 base → 3 at ≥64rem → 5 at ≥90rem; **stays 2 columns at ≤520px** with shrunk type | No single-column phone layout; card count diverges (see §7)                                                                       |
| Home grid           | `1.8fr / 1fr`                                               | `1.65fr / 0.85fr`, stacks ≤760px                                                            | Minor ratio difference only                                                                                                       |
| Settings            | `.settings-layout`: `1.5fr / 1fr` + stack                   | Single column; only page width changes at ≥960px (`app.css:1107-1110`)                      | Forms stack full-width; no two-pane layout                                                                                        |
| Global shell ≤900px | Sidebar overlay drawer, collapse above                      | Same pattern (260px / 76px)                                                                 | Minor: mock collapsed width 72px                                                                                                  |
| Editor paper        | Rendered markdown, gutter controls on hover/focus           | Textareas with always-visible per-block controls (checkbox, flag, type select, actions)     | Visual density and affordances differ; part of the canvas redesign (Iteration 2), not CSS-only                                    |
| Tables              | `min-width: 520px` (articles 620px), horizontal scroll      | `.table-scroll` horizontal scroll                                                           | Comparable                                                                                                                        |

## 5. Open decisions: already decided vs genuinely open

The product graph lists all 28 `OQ-` and 12 `D-` items as undecided, but
later decisions in `docs/acp-clients-design.md` (2026-12-28/29) and the
current implementation already settle several. Grilling those again would
waste the developer's time, so they are recorded here as **pre-decided**
and excluded from the OQ/D round (each still gets a verification row in §6
where the implementation must be checked against the decision).

**Pre-decided / already implemented — do not re-grill:**

- `D-01`/`OQ-28` (persistence boundary): durable SQLite for articles,
  notes, clients, routes, global and per-article settings
  (`acp-clients-design.md` Persistence, 2026-12-28). Remaining open
  sub-questions: flags/proposals persistence, and direct-Editor-nav
  behaviour (currently the Editor nav link goes to `/posts`).
- `D-06` partially: `OQ-06`, `OQ-07`, `OQ-19` decided 2026-12-29 — live
  discovery, free-text unverified fallback, edits invalidate verification.
  Still open: `OQ-08` (default on inactive client), `OQ-09` (removal
  confirmations / remapping disclosure), `OQ-10` (≥1 effective active
  route invariant vs explicit zero-active state).
- `D-02`/`OQ-01` partially: per-article tone storage implemented
  (schema v5). Still open: pass tone/guidelines into proposal prompts;
  Cancel/revert path in the tone modal.
- `D-05`/`OQ-02`, `OQ-03` mostly implemented: global and article AI
  forms stage until Save (PUT on submit). `OQ-04`/`OQ-05` are
  assistant-dependent; defer to Iteration 3.
- `D-11` mostly decided: Home uses persisted, measurable data ordered by
  `updated_at` desc (2026-12-29). `OQ-16` (mock seed bodies) is moot — the
  app has no fixtures. `OQ-27` is implemented: `updatePostMetadata` /
  `setPostStatus` bump `updated_at` on change (`db.ts:455-487`); verify by
  test, do not grill.
- `D-12` partially: real ACP execution is decided (generic clients,
  tool-free proposals); publishing, multi-user/sharing, sync, version
  history remain to be confirmed as non-goals.

**Genuinely open — the Iteration-0 grill (dependency order):**

1. `D-02`/`OQ-01` (prompt pass-through) — blocks Iteration 2/3 prompt work.
2. `D-04`/`OQ-26` (minimum passage length / scope granularity) — blocks
   Iteration 3 selection design.
3. `D-07`/`OQ-14`, `OQ-15`, `OQ-22` (proposal cardinality, visibility,
   formatting fidelity on accept) — blocks Iteration 3.
4. `D-03`/`OQ-11`–`OQ-13`, `OQ-21` (notes cardinality, anchor survival,
   accept-integrity when no note exists) — blocks Iteration 3/4.
5. `D-09`/`OQ-17`, `OQ-23` (undo/redo expectation, empty-document UX,
   H1–H6 command consistency) — blocks Iteration 2.
6. `D-10`/`OQ-18` (import/export disposition) — blocks Iteration 2
   scope; recommendation: remove stubs, keep Copy only.
7. `D-08`/`OQ-20`, `OQ-25` (overlay focus/dismissal consistency) —
   blocks Iteration 1 completion.
8. `D-06` remainder (`OQ-08`–`OQ-10`) — blocks Iteration 4.
9. `D-01` remainder (flags/proposals persistence; Editor nav) and
   `D-11` remainder (confirm the 5-card KPI set) — blocks Iteration 4.
10. `D-12` remainder (confirm publishing/sharing/sync/version-history
    non-goals) — can be decided last, in one pass.

## 6. Ordered work (iterations)

**Iteration 0 — Decision record.** Grill the ten open items above
(§5), record each decision with its `OQ-`/`D-` ID in a decision note
referenced from this document; update `docs/acp-clients-design.md` only
where the decision extends the ACP model. Gate: every `OQ-01`–`OQ-28` /
`D-01`–`D-12` is either decided, pre-decided (§5), or explicitly deferred
with a reopening condition. No code.

**Iteration 1 — Layout foundation (no behaviour change).** Depends on
`D-08` decisions. Sticky editor panels with `max-height` scrolling;
drawer focus trap + scroll-lock; topbar wrap at 1360/900; KPI grid
4→2→1 (decide the card set first, §5 item 9); settings two-pane
`1.5fr / 1fr` collapsing to one column; Editor nav link to a real editor
entry point. Reuse existing theme variables (`src/app.css`) and the
drawer state helpers. Gate: viewport Playwright tests (390/760/900/1180/
1360/1440) pass; `vp check` + `vp test` green.

**Iteration 2 — Block model and canvas.** Depends on `D-09`, `D-10`.
Document v5: table and image blocks, inline marks (bold/italic/strike/
code/link/colours) with markdown serialisation, H1–H6 everywhere or an
explicit "more levels" affordance; rich block editing replacing
textareas; insert/slash/toolbar completeness (10 commands, align,
inline chips). Migration v4→v5 preserving all existing documents.
Gate: round-trip oracle tests + migration tests; rendered-component
tests for insert/slash/convert; `vp check` + `vp test` green.

**Iteration 3 — Passage scope and AI assistant.** Depends on `D-02`,
`D-04`, `D-07`, `D-03`. Character-range selection with safe-range and
fingerprint invalidation; floating selection bar (formats, link, colours,
Ask AI, flag); emoji picker; context menu; assistant modal wired to the
**selected route** (replacing the hardcoded `omp` writer construction);
tone/guidelines in the proposal prompt per `D-02`. Gate: E2E
accept/reject loop against a fake ACP peer; proposal staleness and
note-preservation tests; `vp check` + `vp test` + `vp run test:e2e` green.

**Iteration 4 — Inspector/settings polish and boundaries.** Depends on
remaining `D-06`, `D-01`, `D-11`, `D-12`. Verified capability
`<select>`s with effective-settings state; tone presets; note-anchor
balloon; removal confirmations and remapping disclosure; ≥1-effective-
route invariant or explicit zero-active UI; confirmed non-goals recorded.
Gate: `vp check` + `vp test` + `vp run test:e2e` green; bead for the
iteration closed only with observed evidence.

## 7. Acceptance criteria

- **AC-01** (Iter. 0): Every `OQ-01`–`OQ-28` and `D-01`–`D-12` has a
  recorded status: decided, pre-decided (citing §5 evidence), or deferred
  with a reopening condition.
- **AC-02** (Iter. 1): At ≥1360 px the editor shows three columns with
  both panels sticky and internally scrollable; below 1360 px panels are
  drawers with scrim, scroll-lock and focus trap, one open at a time.
- **AC-03** (Iter. 1): Home KPI grid renders 4 columns at ≥1180 px,
  2 at mid widths, 1 at ≤520 px; settings renders two panes above its
  breakpoint and one column below; no horizontal page overflow at
  390/760/900/1180/1360/1440 px.
- **AC-04** (Iter. 2): Documents round-trip markdown ↔ block model for
  all 10 block types and inline marks without loss; v4 documents migrate
  to v5 unchanged in content.
- **AC-05** (Iter. 2): Insert, slash and block-menu expose the same
  10 commands and H1–H6; converting a block preserves its text and id.
- **AC-06** (Iter. 3): A passage selection produces a proposal scoped
  exactly to that range; editing the document invalidates it; accept
  applies only the selected range, reject changes nothing; notes are
  never modified by accept.
- **AC-07** (Iter. 3): Proposal generation uses the route selected in
  effective AI settings (global → per-article override); no hardcoded
  peer remains in the request path.
- **AC-08** (Iter. 3): Tone/guidelines reach the proposal prompt when
  the per-article override is on, and are absent when it is off.
- **AC-09** (Iter. 4): Model/thinking choices are either verified
  capability options or visibly labelled unverified free text; deleting
  a client/route asks for confirmation and discloses remapped settings.
- **AC-10** (all): `vp check`, `vp test`, and `vp run test:e2e` all
  pass on the iteration's final revision (E2E requires a free Vite
  command lock; a blocked run is `blocked`, never `verified`).

## 8. Verification plan

| AC    | Method                    | Oracle / expected result                                                                                                               | Evidence (planned — none performed yet for Iterations 1–4) |
| ----- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| AC-01 | Review                    | Decision note covering all 40 IDs, each with status and source; pre-decided rows cite `acp-clients-design.md` or `db.ts`               | Decision note + this document updated                      |
| AC-02 | Test (Playwright)         | Panel bounding boxes sticky at 1360/1440; drawer trap test: Tab cycles within drawer, Escape restores trigger focus                    | Viewport spec run record (command, revision)               |
| AC-03 | Test (Playwright)         | Computed grid columns per viewport; `document.scrollingElement.scrollWidth <= innerWidth` at all six widths                            | Screenshot + assertion run record                          |
| AC-04 | Test (unit, oracle)       | Property/round-trip tests: `serialize(parse(md))` stable for all block types/marks; migration fixtures v4→v5 content-equal             | `vp test` run record                                       |
| AC-05 | Test (component)          | Rendered insert/slash/block-menu expose identical command sets; convert preserves text/id                                              | Component test run record                                  |
| AC-06 | Test (E2E, fake ACP peer) | Accept changes only the selected range; reject is a no-op; stale proposal cannot be accepted; note text unchanged                      | E2E run record with fake-peer fixture                      |
| AC-07 | Test (integration)        | With two routes configured, generation spawns the override route's command/args (observed via fake peer)                               | Integration test run record                                |
| AC-08 | Test (unit)               | Prompt built from effective settings contains tone/guidelines iff override on                                                          | Unit test run record                                       |
| AC-09 | Test (component/E2E)      | Verified route shows capability options; unverified shows labelled free text; delete requires confirmation and lists remapped articles | Component/E2E run record                                   |
| AC-10 | Test                      | All three commands exit 0 on the final revision                                                                                        | Command outputs with revision                              |

## 9. Gates, assumptions, risks, blocked items

- **Gates.** `BASELINE` (this document + §5 pre-decisions): required,
  met. `ITERATION-VERIFIED`: required per iteration (AC-10). `DECISIONS-
  LOCKED`: required before Iterations 1–4 respectively (AC-01 subsets).
  `RELEASE-ACCEPTED`: not applicable — no release in scope.
- **Assumptions.** A-1: `omp` remains available as a development peer
  only (owner: developer; unconfirmed). A-2: the product graph's static
  mock analysis is accurate where no browser check exists (owner: this
  check; mitigated by Iterations 1–3 E2E).
- **Risks.** R-1: canvas redesign (Iter. 2) touches the autosave/version
  path — mitigate with migration + round-trip oracles before UI work.
  R-2: route wiring (Iter. 3) changes the only working AI path —
  mitigate with a fake-peer E2E gate before removing the `omp` default.
  R-3: E2E cannot run while a stray `vp dev` holds the command lock —
  mitigate by running E2E on a free lock and recording `blocked` honestly.
- **Blocked.** E2E baseline: blocked by pre-existing dev-server lock
  (PID 23070 on `:5174`), owner: developer (stop the stray server);
  next allowed action: rerun `vp run test:e2e` on a free lock.
- **Open decisions.** §5, items 1–10. Nothing in §5 is decided by this
  document.

## 10. Bead mapping (created after this document)

One epic, five iteration tasks, chained by dependencies (each depends on
the previous). Created 2026-12-30 after this document, then read back with
`br show` / `br dep tree` (all `open`, unclaimed; no `br sync` run — the
JSONL flush remains a separate, explicitly authorised step).

| Bead                                              | Type | Depends on  | Covers                     |
| ------------------------------------------------- | ---- | ----------- | -------------------------- |
| `ai-content-writer-svelte-parity-programme-2b0`   | epic | —           | AC-01–AC-10                |
| `ai-content-writer-svelte-parity-iteration-0-jej` | task | epic        | AC-01                      |
| `ai-content-writer-svelte-parity-iteration-1-h1e` | task | Iteration 0 | AC-02, AC-03, AC-10        |
| `ai-content-writer-svelte-parity-iteration-2-mf9` | task | Iteration 1 | AC-04, AC-05, AC-10        |
| `ai-content-writer-svelte-parity-iteration-3-3zy` | task | Iteration 2 | AC-06, AC-07, AC-08, AC-10 |
| `ai-content-writer-svelte-parity-iteration-4-ndo` | task | Iteration 3 | AC-09, AC-10               |

**Next action (developer):** the Iteration-0 OQ/D grill runs next
(frontier order in §5, items 1–10), on bead
`ai-content-writer-svelte-parity-iteration-0-jej`.
