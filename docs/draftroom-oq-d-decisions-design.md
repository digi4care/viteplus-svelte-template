# Draftroom OQ/D decisions — Iteration 0

Date: 2026-12-30. Status: **decided** (grill finished; bead
`ai-content-writer-svelte-parity-iteration-0-jej`). This document records
the decisions taken in the Iteration-0 grill for the parity programme
(`docs/parity-check-2026-12-30.md`, epic
`ai-content-writer-svelte-parity-programme-2b0`). It covers the
genuinely open `OQ-`/`D-` items from
`docs/product-graph/draftroom-product-graph-proposal.md` §8. Items
already settled by `docs/acp-clients-design.md` (2026-12-28/29) or by the
current implementation are listed as pre-decided in §7 and were not
re-grilled. All 15 grill questions were answered by accepting the
recommended option; no question was deferred or reopened.

## Summary

Iteration 0 locks the product decisions that Iterations 1–4 build on:
per-article tone/guidelines flow into proposal prompts; passage scope
needs at least 3 characters and stays in one global, always-visible
scope/proposal slot; notes are multiple, block-anchored and never
silently dropped, and note absence never blocks Accept; inline
formatting survives Accept; there is no application undo in these
iterations; import/export are out of scope; overlays share one
Escape/focus discipline; at least one effectively active route must
always exist; flags/proposals stay session-only; and publishing,
sharing, sync and version history are permanent non-goals. A standing
design constraint applies throughout: the editor must feel like
composing an article on paper — rendered markdown, gutter
insert/handle controls on hover/focus — not like filling in form
fields with textareas.

## Terms

- **scope** — the selected passage or blocks a proposal is generated
  from and may change. Avoid: "selection target", "focus".
- **proposal** — an inert AI rewrite suggestion for a scope; nothing
  changes until the author explicitly accepts it. Avoid: "edit",
  "rewrite result".
- **effective settings** — the resolved route/model/thinking/mode tuple
  for the current article: global defaults with a per-article override
  where enabled. Avoid: "current settings", "active config".
- **paper canvas** — the editor surface where blocks render as readable
  article text (headings, lists, quotes) with insert/handle controls in
  the gutter, instead of textareas and type selects. Avoid: "form",
  "block editor fields".

## Why

The mock is a visual example with simulated behaviour: session-only
state, a 700 ms assistant timer, sample models, and stub
import/export. The parity programme
(`docs/parity-check-2026-12-30.md`) closes the gaps between the mock
and the SvelteKit/SQLite implementation without copying those
simulations. Iterations 1–4 cannot start on assumptions: the canvas
redesign (Iteration 2), passage scope and assistant (Iteration 3) and
settings polish (Iteration 4) each depend on product rules that the
product graph left undecided. The developer asked for these decisions
to be taken in a grilling interview before any code, with the
look-and-feel constraint that composing an article in the editor must
feel like writing on paper, the way the mock's canvas does.

## Locked decisions

Each durable decision below lists the ratings of every option on the
grill axes (ux = user experience; correct = technical correctness;
risk = what can go wrong and how badly; cost = recurring cost per use,
never build effort), the decision in bold, then why each rejected
option lost. Ratings are the ones recorded during the grill.

### D-02 / OQ-01 — Tone & guidelines enter the proposal prompt (q1)

Decision: **A — when the per-article override is on, tone/guidelines
go into the proposal prompt; when off, the global defaults are used.**

| Option                                                                       | ux    | correct | risk  | cost  |
| ---------------------------------------------------------------------------- | ----- | ------- | ----- | ----- |
| **A** — pass tone/guidelines into the prompt (override on; globals when off) | good  | good    | mixed | mixed |
| B — store and display, no effect on text transforms yet                      | mixed | good    | good  | good  |
| C — remove the article tone override; globals only                           | poor  | mixed   | good  | good  |

Rejected: B keeps a promise ("this article") without effect; C throws
away per-article storage that is already implemented and tested. The
decision's weakest axis is risk: tone can weigh surprisingly heavily in
output, so the prompt must frame tone as steering, not a hard
requirement. The storage half of OQ-01 was already implemented
(schema v5); this decision settles the prompt half.

### D-07 — One global scope/proposal, always visible (q3)

Decision: **A — one global scope + proposal slot, reset on article
switch, but always visible whenever a scope or proposal exists.**

| Option                                                                  | ux   | correct | risk  | cost |
| ----------------------------------------------------------------------- | ---- | ------- | ----- | ---- |
| **A** — one global slot, reset on switch, always visible                | good | good    | good  | good |
| B — per-article proposal buffers, kept across switches                  | good | mixed   | mixed | poor |
| C — one global slot, reset, visibility gated on the active block (mock) | poor | mixed   | mixed | good |

Rejected: B doubles stale/version validation per article for a benefit
that can come later; C hides review state when the author moves between
blocks — the mock's own inconsistency. A keeps the simple slot model
and the existing fingerprint/version staleness logic.

### D-03 / OQ-11 — Multiple block-anchored notes, orphaned notes stay (q4)

Decision: **A — multiple notes per article, block-anchored; when the
anchor text is edited away or the block converted, the note stays
visible as an orphan note in the inspector — never silently removed.**

| Option                                                               | ux    | correct | risk  | cost  |
| -------------------------------------------------------------------- | ----- | ------- | ----- | ----- |
| **A** — multiple, block-anchored, orphan notes visible               | good  | good    | mixed | mixed |
| B — one note per article, unanchored list when the anchor disappears | mixed | good    | good  | good  |
| C — range-offset anchors that survive edits, warn on conversion      | good  | mixed   | poor  | poor  |

Rejected: B re-imposes the mock's single-note limit that the durable
SQLite model already outgrew; C's offset drift is exactly what the
mock tried to avoid with literal-text matching. A's weakest axis is
risk: a block anchor is coarser than a passage anchor, but notes are
deliberately separate from passage scope (Iteration 3).

### D-03 / OQ-21 — Note absence is neutral for Accept (q5)

Decision: **A — absence of a note is neutral; if a note existed
before Accept, it must be unchanged afterwards.**

| Option                                                | ux   | correct | risk | cost  |
| ----------------------------------------------------- | ---- | ------- | ---- | ----- |
| **A** — absence neutral; presence must be preserved   | good | good    | good | mixed |
| B — Accept requires a note (the mock's implicit rule) | poor | poor    | poor | good  |
| C — never check notes on Accept                       | good | mixed   | poor | good  |

Rejected: B makes Accept always roll back on note-less articles (the
mock's static bug); C abandons the note-protection policy. A's only
mixed axis is cost — the before/after comparison — which the mock
already performed in essence.

### D-08 / OQ-20, OQ-25 — One focus and dismissal discipline (q10)

Decision: **A — every `tabindex="0"` affordance is keyboard-operable
(the note mark opens the note); Escape closes inline confirms as well
as overlays; drawer focus is determined before `drawerOpen` is reset.**

| Option                                                                               | ux    | correct | risk  | cost  |
| ------------------------------------------------------------------------------------ | ----- | ------- | ----- | ----- |
| **A** — all affordances operable; Escape everywhere; focus before reset              | good  | good    | good  | mixed |
| B — balloon is the sole note control; Escape only for overlays; Cancel-only confirms | mixed | good    | good  | good  |
| C — fix only the drawer focus order                                                  | mixed | mixed   | mixed | good  |

Rejected: B leaves a focusable mark that does nothing — the mock fault
the requirement set calls out. C fixes one symptom and leaves the
Escape/focus inconsistencies. A's mixed cost axis is the extra
Escape handlers and focus tests.

### D-06 restant / OQ-08–OQ-10 — Active-route invariant and removal confirmation (q11)

Decision: **A — at least one effectively active route (on an active
client) must exist across all paths; removing a client/route asks for
confirmation and discloses remapped articles; Make default on an
inactive client is blocked with an explanation.**

| Option                                                                  | ux    | correct | risk  | cost  |
| ----------------------------------------------------------------------- | ----- | ------- | ----- | ----- |
| **A** — invariant enforced; confirmed removal with remapping disclosure | good  | good    | good  | mixed |
| B — zero-active state allowed; removal immediate but remapping shown    | mixed | mixed   | mixed | mixed |
| C — current mock behaviour (toggle-only guard, immediate removal)       | poor  | poor    | poor  | good  |

Rejected: C preserves the false-success toast ("Default route updated.")
and silent remapping; B leaves Iteration 3 without a guaranteed route
to generate through. The verification half of D-06 (live discovery,
free-text unverified fallback, edits invalidate verification) was
already decided 2026-12-29; this decision settles the lifecycle half.

### D-07 restant / OQ-22 — Accept preserves inline formatting (q14)

Decision: **A — Accept preserves the formatting of unchanged segments
and parses the proposed text as markdown.**

| Option                                                               | ux    | correct | risk  | cost  |
| -------------------------------------------------------------------- | ----- | ------- | ----- | ----- |
| **A** — preserve unchanged segments; parse proposed text as markdown | good  | good    | mixed | poor  |
| B — plain-text replacement (mock)                                    | poor  | good    | good  | good  |
| C — preserve only bold/italic/links; strip colours                   | mixed | mixed   | mixed | mixed |

Rejected: B silently flattens formatting on every accepted proposal —
the worst UX surprise of the mock once Iteration 2 introduces inline
marks; C draws an arbitrary line through the mark model. A's cost axis
is poor because parsing and merging proposed markdown needs a
merge-test set, reusing the Iteration-2 serialiser.

### D-12 restant — Permanent non-goals (q15)

Decision: **A — publishing, multi-user/sharing, cloud sync and
version history are permanent non-goals for Draftroom.**

| Option                                                             | ux    | correct | risk  | cost |
| ------------------------------------------------------------------ | ----- | ------- | ----- | ---- |
| **A** — confirm all four as permanent non-goals                    | good  | good    | good  | good |
| B — keep them as candidates for a future separately approved brief | mixed | mixed   | mixed | good |
| C — version history as a candidate now (autosave versions exist)   | mixed | mixed   | poor  | poor |

Rejected: B leaves the product boundary vague; C builds a history UI on
an internal version counter designed as a conflict mechanism, not as
user-facing history. Real ACP execution (generic clients, tool-free
proposals) was already decided; this decision settles the remaining
boundary.

## Routine choices

- **D-04 / OQ-26 (q2): B** — a passage needs at least 3 normalised
  characters to count as review scope (mock rule), alongside the
  safe-range guard (outside notes).
- **D-09 / OQ-17 (q6): A** — no application undo/redo in these
  iterations; native typing undo plus version-checked autosave is the
  safety net, honestly labelled. Accept stays protected by
  version/scope validation. Undo may come as a separate iteration once
  the block model is stable.
- **D-09 / OQ-23 (q7): B** — a designed empty-document state with a
  call to action (new paragraph / insert) when all blocks are deleted,
  while keeping the trailing-paragraph invariant.
- **D-09 (q8): A** — H1–H6 everywhere: insert, slash, turn-into and
  toolbar, one command set.
- **D-10 / OQ-18 (q9): A** — import/export removed from the product
  surface; Copy Markdown / Copy rendered remain the transfer paths.
- **D-01 restant (q12): A** — flags and pending proposals stay
  session-only (reset on article switch, per q3); the Editor nav opens
  the last loaded article, otherwise a new blank draft.
- **D-11 restant (q13): A** — keep the current five real KPI cards
  (drafts, ready, words, most recently updated, active routes/clients);
  no notes/proposal metric (excluded by the 2026-12-29 Home decision).

## Verified facts (established by reading the code, not asked)

- Per-article tone storage exists (SQLite schema v5: `tone_override`,
  `tone`, `guidelines`), but `proposal-writer.ts` sends no
  tone/guidelines — hence q1 settled the prompt half only.
- `OQ-27` is already implemented: `updatePostMetadata` and
  `setPostStatus` bump `updated_at` when values change
  (`src/lib/server/db.ts:455-487`); no decision was needed.
- Global and article AI forms stage until Save (PUT on submit), so
  `OQ-02`/`OQ-03` needed no decision.
- Verification semantics (`OQ-06`, `OQ-07`, `OQ-19`) were decided
  2026-12-29 in `docs/acp-clients-design.md` (live discovery, explicit
  unverified fallback, edits invalidate verification).
- `OQ-16` (mock seed bodies) is moot: the app has no fixtures.

## Risks

- **R-1 — Accept merge (q14):** parsing proposed markdown and merging
  unchanged segments is the most complex new logic in Iteration 3;
  mitigate with a merge-test set before the assistant modal is wired.
- **R-2 — Paper canvas (Iteration 2):** replacing textareas changes
  the autosave/version path; mitigate with migration (v4→v5) and
  round-trip oracles before UI work.
- **R-3 — Route wiring (Iteration 3):** removing the hardcoded `omp`
  writer changes the only working AI path; mitigate with a fake-peer
  E2E gate before the default is removed.
- **R-4 — KPI grid (Iteration 1):** the five-card Home decision (q13)
  must be applied together with the 4→2→1 breakpoints, or the
  single-column phone layout regresses.

## Deferred

- **OQ-04, OQ-05 (assistant-dependent):** whether the assistant's
  "Save these AI settings" also saves the model, and whether a saved
  model influences the assistant preview. Reopen when the assistant
  modal is built in Iteration 3; the save-settings label must then
  match the fields actually written.
- **OQ-13 rollback structure:** if an Accept fails its note-preservation
  check, rollback must restore node structure/formatting, not only
  text. The preservation rule itself is decided (q5); the rollback
  mechanism is verified in Iteration 3's E2E suite.
- **Undo/redo** (q6): deferred as a separate iteration after the
  block model stabilises; until then, the no-undo limitation is
  documented in the UI.

## Open threads

None. Every discussion thread in the grill ended in an answer; the
look-and-feel statement recorded on q6 (paper canvas) is carried as
the standing design constraint in the Summary.
