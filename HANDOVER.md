# Handover — next session

Read this first, then `PROGRESS.md`, then
`docs/parity-check-2026-12-30.md` §6–§10 and
`docs/draftroom-oq-d-decisions-design.md`. Do not re-litigate decided
items; both docs record them with evidence.

## Where things stand

- The parity programme is **complete**: iterations 0–4 and the
  paper-canvas presentation are closed, and the epic
  (`…-parity-programme-2b0`) is closed. All 42 beads are closed.
  Final verification (observed): `vp check` green, `vp test`
  123/123, `vp run test:e2e` 34/34. The working tree is
  **uncommitted** — commit only when explicitly asked.
- Beads (Rust `br`, never Go `bd`): `br ready --json` returns
  nothing. New work needs a new bead first.

## Recommended next step

No open work in the parity programme. If continuing: pick a follow-up
from the known limitations in `PROGRESS.md` (e.g. passage scope for
lists/tables, live-ACP E2E evidence), create a bead for it, and start
with a failing test for one vertical slice. Passage scope lives in
`src/lib/components/editor/passage-scope.ts`; generation is
route-wired via `generateProposalForPost` +
`resolveEffectiveAiSettings`; route lifecycle guards live in
`src/lib/server/route-lifecycle*.ts`.

## Rules and gotchas (repo-enforced)

- **Skills first**: read the relevant `SKILL.md` before starting work
  (mandatory: `sveltekit-best-practices`, `typescript-best-practices`,
  `assertcheck-existing` for modified TypeScript, `headless-component-architecture`
  for drawer/selection behaviour, `refactoring-ui` + `ux-heuristics`
  for layout/UI, `test-driven-development` for behaviour changes).
  Project-local skills live in `.agents/skills/`; global ones in
  `~/.agents/skills/`.
- **TypeScript only**, `lang="ts"` on every Svelte script; fix all type
  errors — never suppress (`@ts-ignore`, silent casts, `x!`).
- **assertcheck** (`assertcheck@0.9.2`): guards before logic, no silent
  failures. Scanner: `node ~/.agents/skills/assertcheck-existing/scripts/scan.mjs <path>`.
  Two storage catches in `src/lib/last-article.ts` are settled in
  `.assertcheck/decisions.md`.
- **assertcheck API**: use `assert.greaterOrEqual` / `assert.less` /
  `assert.greater` — there is no `gte`/`gt`/`lt`.
- **Mock discipline**: the mock is a visual example only. Never promote
  its fixtures, 700 ms assistant timer, sample models/routes, or
  session-only behaviour into requirements. Behavioural truth is the
  product graph; backend truth is `docs/acp-clients-design.md`
  (ACP universal; `omp` is the current peer only).
- **Commands**: `vp check`, `vp test --run`, `vp run test:e2e`. The
  Playwright config uses a fixed temp DB and port 5179; if a run is
  killed by a timeout, an orphan `vp dev --port 5179` may hold the port
  — kill it before re-running. `br ready --json`, `br update <id>
  --claim --actor assistant --json`, `br close <id> --reason "…"
  --actor assistant --json`, `br sync --flush-only` (only when
  preparing a handoff/commit).
- **E2E gotchas learned this session**: wait for hydration before
  clicking (SSR renders the toolbar first — gate on the block-1 _type
  select_, a form control; the rendered `div[role=button]` is not
  disabled by `fieldset[disabled]` pre-hydration); blocks render
  until clicked — use `openBlockEditor(page, n)` from
  `e2e/editor-helpers.ts`; the Inspector is a drawer below 1360px
  (toolbar “Settings” opens it, mobile panels button ≤700px); the
  drag handle is covered by the note button at its centre — press near
  its right edge and end the drag above the target block (handle
  centre falls in the dragged item's own slot with rendered blocks);
  the suite shares one database, so empty-state tests must clear all
  posts first (paginated delete loop in
  `e2e/posts-dashboard.spec.ts`).
- **Versioning**: SemVer + Keep a Changelog; `package.json` version
  is the source of truth. Record user-facing changes under
  `[Unreleased]` in `CHANGELOG.md`. No commits/tags/releases unless
  explicitly asked.
- **Language**: English for all documentation, code comments and UI
  copy; communicate with the developer in Dutch.

## First commands for the new session

```sh
git status --short          # confirm the uncommitted baseline
vp check && vp test --run   # confirm green before touching anything
br ready --json             # confirm no open beads remain
```

Then create a bead for the chosen follow-up and start with a failing
test for one vertical slice.
