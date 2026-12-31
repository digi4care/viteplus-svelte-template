# Progress — Draftroom parity programme

Updated: 2026-12-30 (end of session). Baseline revision: `main` @ `09c02bf`.
**Working tree is uncommitted** — all work below lives in modified and
untracked files (see `git status`). No commits, tags or releases were made.

## Goal

Bring the SvelteKit/SQLite implementation in line with the mock at
`docs/ai-content-writer-full-prototype.html` — split parity check
(technical + layout/responsive), then a five-iteration plan. Parity
means closing gaps toward the mock's behaviour/layout, **not** copying
mock-only fixtures, timers, sample models or session-only state.
Governing sources: `docs/product-graph/draftroom-product-graph-proposal.md`
(28 surfaces `S-…`, 109 flows `F-…`, 28 `OQ-…`, 12 `D-…`) and
`docs/acp-clients-design.md`.

## Verification status (observed 2026-12-31, final state)

| Check             | Result                                                  |
| ----------------- | ------------------------------------------------------- |
| `vp check`        | ✅ All files formatted; no lint/type errors in 84 files |
| `vp test --run`   | ✅ 30 files, 131 tests passed                           |
| `vp run test:e2e` | ✅ 36 passed, 0 failed                                  |

## Done

- **Parity check + plan** — `docs/parity-check-2026-12-30.md` (312 lines):
  technical matrix for all 28 `S-` surfaces, layout/responsive matrix,
  iterations 0–4, acceptance criteria AC-01–AC-10, verification plan,
  bead mapping.
- **Iteration 0 — OQ/D decision record** (bead `…-parity-iteration-0-jej`,
  **closed**). Planorama grill, 15/15 answered (all recommendations
  accepted). Recorded in `docs/draftroom-oq-d-decisions-design.md` (281
  lines). Key decisions: tone/guidelines into proposal prompts (q1=A);
  one global scope/proposal, always visible (q3=A); multiple
  block-anchored notes, orphan notes stay (q4=A); note absence neutral
  for Accept (q5=A); no application undo in these iterations (q6=A);
  designed empty-document state (q7=B); H1–H6 everywhere (q8=A);
  import/export removed (q9=A); one focus/dismissal discipline (q10=A);
  ≥1 effectively active route + confirmed removal (q11=A); flags/proposals
  session-only, Editor nav opens last article (q12=A); keep 5 KPI cards
  (q13=A); Accept preserves inline formatting (q14=A); publishing,
  sharing, sync, version history are permanent non-goals (q15=A).
  Standing constraint: the editor must feel like composing an article
  on paper (rendered markdown, gutter insert/handle), not like form
  fields. Pre-decided items (D-01/D-06/D-11 partial, OQ-27, …) were
  recorded, not re-grilled.
- **Iteration 1 — Layout foundation** (bead `…-parity-iteration-1-h1e`,
  **closed**). Sticky editor panels ≥1360px; drawers below 1360px with
  scroll-lock, focus trap (`drawerFocusTarget` in
  `src/lib/components/editor/editor-panels.ts`) and focus restore;
  editor toolbar wraps at 1360px; KPI grid 1→2→3→5 columns; Settings
  two panes ≥960px; Editor nav opens last loaded article
  (`src/lib/last-article.ts`, localStorage key `draftroom.lastArticleId`).
  New `e2e/editor-layout.spec.ts` (4 tests).
- **E2E suite rehabilitation** (bead
  `…-e2e-suite-rehabilitation-0lk`, **closed**). Fixed seed drift
  (document version 3→4→5, heading `level`, row-version seeds), the
  “New draft”→“New article” and “Posts”→“Articles” renames, Inspector
  Block-tab flows, “Saved”/title strict-mode assertions, shared-DB
  empty-state clearing (paginated delete loop), and the drag-handle hit
  area. Suite went from 9/29 to 29/29 green.
- **Iteration 2 — Block model and canvas** (bead
  `…-parity-iteration-2-mf9`, **closed**). Document **v5**: inline-mark
  segments, table and image blocks; migrations v1–v4 → v5 (ids and row
  metadata preserved); shared markdown parser/serializer
  (`src/lib/markdown.ts`) with a round-trip oracle (5/5); shared block
  types in `src/lib/blocks.ts`; 10 insert commands, H1–H6 everywhere;
  table/image editing UI in the editor; proposal service/writer and
  accept endpoint on v5 segments. `db.schema-v4.test` replaced by
  `db.schema-v5.test`.
- **Paper canvas presentation** (bead
  `…-paper-canvas-presentation-9un`, **closed** 2026-12-30). Blocks
  render as article text (H1–H6, quote, lists, task lists, code,
  table inputs, image placeholder card — never an `<img>`) with inline
  marks from segments. Clicking a rendered block opens an edit mode
  (textarea + mark toolbar: bold/italic/strike/code/link/colours via
  `src/lib/components/editor/inline-marks.ts`, 14 unit tests) whose
  value is markdown source parsed with `parseInline`, so marks survive
  edits, save and reload. Gutter `+` inserts a paragraph below a
  block. E2E specs migrated to click-to-edit (`e2e/editor-helpers.ts`);
  new `e2e/paper-canvas.spec.ts`. Gotcha: the rendered block is a
  `div[role=button]`, not a form control, so `fieldset[disabled]`
  does not gate it pre-hydration — hydration checks gate on the type
  select instead.
- **Iteration 3 — Passage scope and AI assistant** (bead
  `…-parity-iteration-3-3zy`, **closed** 2026-12-31). Passage ranges
  over paragraph/heading/quote/code plain text (≥3 normalised chars,
  one global scope, fingerprint invalidation) in
  `src/lib/components/editor/passage-scope.ts`; floating selection
  bar with formats/link/colours/emoji/flag/Ask AI plus a persistent
  scope chip and assistant modal. Generation runs through the
  effective route (`src/lib/server/effective-ai-settings.ts`:
  override → global → default → first active) with its command/args/
  env via `generateProposalForPost`; tone/guidelines enter the prompt
  only when the tone override is on (AC-07/AC-08 proven with a fake
  ACP peer). Accept applies only the scoped range, preserving
  unchanged segments and parsing proposed markdown (q14); notes are
  untouched by accept (q5). E2E `e2e/passage-scope.spec.ts` (AC-06).
- **Iteration 4 — Inspector/settings polish, product boundaries**
  (bead `…-parity-iteration-4-ndo`, **closed** 2026-12-31; epic
  `…-parity-programme-2b0` closed with it). Inspector AI settings
  verify the selected route and switch Model/Thinking to capability
  `<select>`s when verified (unverified keeps labelled free text);
  tone presets in Settings and the tone dialog; note-anchor balloons
  plus orphan notes in the Inspector (q4); removal confirmations with
  remapping disclosure and the ≥1 effectively active route invariant
  enforced server-side (`src/lib/server/route-lifecycle.ts`,
  impact endpoints, AC-09 E2E `e2e/settings-removal.spec.ts`);
  non-goals recorded as Product boundaries in README (q15).
- **Passage scope for lists** (bead `ai-content-writer-svelte-tvq`,
  **closed** 2026-12-31). `passage-scope.ts` now handles list,
  ordered-list and task-list blocks: ranges span item boundaries,
  `applyPassageReplacement` preserves marks and `checked` state of
  untouched items, and `markdownSelectionToPlain` maps textarea
  markdown-source selections back to plain-text offsets (also fixing
  the same latent mismatch for marked paragraphs/headings/quotes).
  E2E `e2e/passage-scope-list.spec.ts`.
- **Live ACP E2E evidence** (bead `ai-content-writer-svelte-87n`,
  **closed** 2026-12-31). `e2e/acp-route-e2e.spec.ts` seeds a fake
  ACP peer as a configured route via the Settings API and drives the
  real `/proposal` → review → accept path from the browser, asserting
  the persisted document — no fetch mocking.

## Open

None — all 42 beads closed.

Tracker totals: 42 beads, 42 closed, 0 open. `br sync --flush-only` was
run after each close; the JSONL export may still lag the DB — run
`br sync --flush-only` again before committing `.beads/`.

## Known limitations (honest)

- Passage scope covers paragraph/heading/quote/code and list/task-list
  blocks; tables remain whole-block scope (2D ranges are ambiguous).
- The E2E suite shares one temporary database; empty-state tests delete
  all posts via the bulk action first (paginated loop).
- Live-ACP E2E evidence uses a fake peer through the real proposal
  path; no test drives the real `omp` peer (model availability is
  environment-dependent).
- The stray dev-server lock on `:5174` (PID 23070, another terminal's
  `vp dev`) blocked E2E early in the session; it was stopped by the
  developer. Playwright's own `:5179` server can orphan if a run is
  killed with a timeout — kill the `vp dev --port 5179` process before
  re-running.

## Change inventory

New files: `docs/parity-check-2026-12-30.md`,
`docs/draftroom-oq-d-decisions-design.md`, `e2e/editor-layout.spec.ts`,
`src/lib/blocks.ts`, `src/lib/last-article.ts` (+ test),
`src/lib/markdown.ts` (+ test), `src/lib/server/db.schema-v5.test.svelte.ts`.
Deleted: `src/lib/server/db.schema-v4.test.svelte.ts`. All other changes
are in `src/app.css`, the editor page, `WorkspaceShell.svelte`,
`src/lib/server/db.ts`, the proposal service/writer/accept endpoint,
`review-scope.ts`, `editor-panels.ts`, `CHANGELOG.md`,
`.assertcheck/decisions.md` (2 settled storage catches) and the 13
rehabilitated `e2e/*.spec.ts` files.
