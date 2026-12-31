# Repository Guidelines

## AI Task Workflow (Branch and Beads Rules)

1. **Keep AI development off `main`:** `main` is read-only for AI development.
   Do not edit project files, run write-mode fixers/formatters, or commit on
   `main`. All development, checks, fixes, and review happen on the task
   branch (in the main checkout on that branch or a dedicated task worktree).
2. **Create or identify one Bead per task first:** Find an existing open Bead
   or create one with `br create ... --json`. A Bead is tracker state in
   `.beads/`, not a Git branch and not something created inside a branch. Do
   not claim it yet; branch first.
3. **Create the task branch immediately after the Bead, before claim or
   edits:** Immediately after Bead identification/creation, before claiming
   the Bead or making any file edits, create and switch to the task branch
   named with the Bead ID (`git switch -c <bead-id>-<short-slug>`). Switch in
   place only after classifying dirty paths as in step 5 and confirming none
   are unrelated or unconfirmed; a `.beads/issues.jsonl` change from this
   task's `br create` may carry over in place only after verifying it holds
   no pre-existing unrelated edits. On a dirty checkout with unrelated or
   unconfirmed changes (including a dirty `main`), do not switch branches in
   place — create a clean task worktree from the base branch instead and
   follow step 5. Never leave AI development changes on `main`.
4. **Verify the Bead is visible, then claim it on the task branch:** Once on
   the task branch (or in its task worktree), run `br show <id> --json` from
   that task checkout before claiming. If it is absent (for example, a clean
   task worktree branched from a base commit that predates `br create`), do
   not copy `.beads/*.db` files or overwrite the worktree's `.beads/issues.jsonl`
   with another worktree's file. Instead, extract only this Bead's JSONL
   record (matching exact `"id"`) from the origin checkout's
   `.beads/issues.jsonl` into a temporary JSONL file outside `.beads/` and
   `.git/`, then import just that file in the task checkout with
   `BEADS_JSONL=<tmp-jsonl> br sync --import-only --allow-external-jsonl --no-auto-flush`
   (never `--rebuild` or `--force`) and re-run `br show <id> --json`. If the
   origin JSONL lacks the record, the import fails or is skipped, or readback
   still cannot find `<id>`, stop and escalate rather than forcing sync,
   rebuilding the database, or importing unrelated issue data. Only after
   `br show` readback succeeds, claim the Bead atomically on the task branch
   with `br update <id> --claim --actor "$ACTOR" --json`, then develop and
   verify there.
5. **Preserve unrelated dirty work; transfer only verified task-owned
   changes:** Inspect and classify every staged, unstaged, and untracked
   path (`git status --short` plus diffs as needed) before switching
   branches or creating a worktree. Carry onto the task branch or worktree
   only changes explicitly attributable to this task and within its
   approved scope, then confirm them with `git status --short` after the
   move. Leave unrelated or unconfirmed dirty/untracked paths untouched in
   their original worktree — never carry, discard, clean, overwrite, or drop
   them. Prefer a clean task worktree (`git worktree add ...`) whenever it
   avoids mixing work; a new worktree starts clean and does not inherit
   dirty files, so transfer only verified task-owned paths (for example via
   a path-scoped patch) and verify the result afterwards. Stop and ask when
   task scope, ownership of a dirty path, or a safe transfer is unclear. If
   Git refuses a switch because local changes would be overwritten, stop and
   preserve the changes safely rather than forcing.
6. **Isolate independent tasks:** Independent Beads use separate branches and,
   when run concurrently, separate worktrees, so dirty files from one task
   never leak into another. Unrelated tasks (for example, this `AGENTS.md`
   workflow update and a package-update task) stay on their own separate task
   branches/worktrees.
7. **Verify and review before any authorized commit, PR, or merge:** Run the
   required checks (`vp check`, `vp test`, `vp build`, plus task-specific
   checks) and complete code review and required fixes on the task branch.
   Merge to `main` only after required checks, QA, and independent review pass
   with no unresolved findings. Staging, committing, pushing, opening PRs, and
   merging remain governed by the repository's explicit-authorization rules
   below and in the Git Policy (no commits unless the task explicitly asks);
   Bead creation, claims, or closure never grant Git authorization. Stage only
   named task-owned paths selectively, never blanket-staging unrelated files.

Assistant-specific rules for this repository. Human-facing documentation
(overview, setup, architecture, features) lives in [README.md](./README.md);
release history lives in [CHANGELOG.md](./CHANGELOG.md). For project specifics
— commands, tooling details, lint/format/test config — read `vite.config.ts`,
`package.json` and the README instead of duplicating them here.

- **Language:** English for all documentation, code comments, UI copy, commit
  messages, issues and PRs, unless a task explicitly requires otherwise.
- **TypeScript only:** do not introduce `.js`/`.jsx` sources; use `lang="ts"`
  on every Svelte script block. Fix all TypeScript errors — never suppress or
  bypass them (`@ts-ignore`, silencing casts, skipped checks).
- **Dependency updates:** run via `npm-check-updates` per its own instructions,
  then `vp install` → `vp check --fix` → `vp test` → `vp build`; resolve every
  warning, error and notice before treating new versions as production-ready.
- **Versioning:** SemVer + Keep a Changelog; the `package.json` version is the
  single source of truth. Below `1.0.0` means initial development. Record
  user-facing changes under `[Unreleased]` in `CHANGELOG.md`. No releases, tags
  or commits unless the task explicitly asks.
- **Playwright research:** do not use Playwright Shell or any npm/npx-based
  setup for Playwright; research with `gh search code "testcontainers
  playwright"`, then follow applicable repository instructions and verify the
  example's stack fits before adopting it.
- **Hooks & analysis:** Vite+ (`.vite-hooks/pre-commit` → `vp staged`) is the
  single pre-commit path — no competing or parallel hook systems. Running
  Fallow is staged code-quality analysis, not a security certification — never
  present it as one.
- **Reconnaissance & planning:** use the `repo-bootstrap` skill for
  repository/VCS/issue-tracker reconnaissance and the `repo-planner` skill for
  turning an outcome plus file/directory scope into a rigorous plan; honor
  both skills' authorization boundaries.
- **Developer decisions:** when a question needs a decision from the developer,
  use the `planorama` skill if a local desktop browser can be opened; otherwise
  ask through the normal conversation. Do not start a Planorama grill for
  factual lookups or trivial clarifications, and honor explicit user
  preference.
- **Issue tracking:** This repository uses Rust beads_rust `br` for issue state and `bv --robot-*` for triage; do not use Go `bd`.

---

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

<!-- bv-agent-instructions-v8 -->

---

## Beads Workflow Integration

This project uses a Beads tracker—either the Go `bd` CLI or the Rust `br` CLI—for issue tracking, plus [beads_viewer](https://github.com/Dicklesworthstone/beads_viewer) (`bv`) for graph-aware triage. Issues are stored in `.beads/`. `bv` auto-discovers supported JSONL exports, including `.beads/issues.jsonl` and legacy `.beads/beads.jsonl`.

**Choose the tracker CLI from this repository's instructions and configuration.** Use `bd` commands in a Go Beads workspace and `br` commands in a beads_rust workspace. Do not run both trackers against the same workspace or infer the tracker solely from the JSONL filename.

### Using bv as an AI sidecar

bv is a graph-aware triage engine for Beads projects. Instead of parsing .beads/issues.jsonl / .beads/beads.jsonl directly or hallucinating graph traversal, use robot flags for deterministic, dependency-aware outputs with precomputed metrics (PageRank, betweenness, critical path, cycles, HITS, eigenvector, k-core).

**Scope boundary:** bv handles _what to work on_ (triage, priority, planning). The selected tracker CLI (`bd` or `br`) handles creating, claiming, modifying, and closing beads.

_*CRITICAL: Use ONLY --robot-* flags. Bare bv launches an interactive TUI that blocks your session._*

#### The Workflow: Start With Triage

**`bv --robot-triage` is your single entry point.** Its `triage` object contains:

- `quick_ref`: at-a-glance counts + top 3 picks
- `recommendations`: ranked actionable items with scores, reasons, unblock info
- `quick_wins`: low-effort high-impact items
- `blockers_to_clear`: items that unblock the most downstream work
- `project_health`: status/type/priority distributions, graph metrics
- `commands`: copy-paste shell commands for next steps

```bash
bv --robot-triage        # THE MEGA-COMMAND: start here
bv --robot-next          # Minimal: just the single top pick + claim command

# TOON output (--format toon): a compact tabular encoding. Measured on this
# repository it is 7% smaller than JSON for --robot-graph but 9-15% LARGER for
# nested payloads (--robot-triage, --robot-plan, --robot-insights,
# --robot-label-health); use --stats to see both sizes before adopting it.
# TOON encoding shells out to the tru binary. With no encoder installed,
# --format toon prints a fallback warning, emits JSON with output_format "json",
# and --stats prints no sizes at all.
bv --robot-graph --format toon
bv --robot-triage --format toon --stats
```

By default, `triage.recommendations` and `triage.quick_ref.top_picks` surface ready, actionable leaf work (pass `--robot-include-inactive` to inspect blocked, deferred, parked, or umbrella epic items; assigned `in_progress` items remain marked `claimable=false`). A suggested action records its original local ID, working directory, and tracker route. Use that route rather than a namespaced display ID or an unrelated current directory. Inspect current tracker state before execution: analysis does not reserve work or guarantee that a later claim succeeds.

#### Other bv Commands

| Command                                             | Returns                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `--robot-plan`                                      | Parallel execution tracks with unblocks lists                                         |
| `--robot-priority`                                  | Priority misalignment detection with confidence                                       |
| `--robot-insights`                                  | Full metrics: PageRank, betweenness, HITS, eigenvector, critical path, cycles, k-core |
| `--robot-alerts`                                    | Stale issues, blocking cascades, priority mismatches                                  |
| `--check-drift --robot-drift`                       | Baseline drift evaluation + live issue health alerts                                  |
| `--robot-suggest`                                   | Hygiene: duplicates, missing deps, label suggestions, cycle breaks                    |
| `--robot-diff --diff-since <ref>`                   | Changes since ref: new/closed/modified issues                                         |
| `--bead-history <id>`                               | Single-bead lifecycle events and correlated git commits                               |
| `--robot-graph [--graph-format=json\|dot\|mermaid]` | Dependency graph export                                                               |

Robot analysis commands default to JSON; `--format toon` selects TOON, and `--robot-help` defaults to text. In JSON mode, `--graph-format=dot` or `mermaid` puts diagram text in the `graph` field (`bv --robot-graph --graph-format=dot | jq -r .graph`).

#### Scoping & Filtering

```bash
bv --robot-plan --label backend              # Scope to label's subgraph
bv --robot-insights --as-of HEAD~30          # Historical point-in-time
bv --recipe actionable --robot-plan          # Pre-filter: ready to work (no blockers)
bv --recipe high-impact --robot-triage       # Pre-filter: top PageRank scores
```

### Tracker Commands for Issue Management

Use exactly one command family, matching the tracker configured for the repository.

#### Rust beads_rust (`br`)

Use `br` 0.6.0 or newer when executing saved claim commands. It rechecks
deferred status and future `defer_until` values when the claim runs, so a
recommendation captured before a deferral cannot bypass it. This requirement
applies to executing tracker claims.

```bash
br ready --json                       # Show issues ready to work (no blockers)
br list --status=open --json          # All open issues
br show <id> --json                   # Full issue details with dependencies
br create --title="..." --type=task --priority=2 --json
br update <id> --claim --json         # Claim for the current actor and start work
br close <id> --reason="Completed" --json
br close <id1> <id2> --reason="Completed" --json
br sync --flush-only                  # Export DB to JSONL after Beads mutations
```

#### Go Beads (`bd`)

```bash
bd ready --json                       # Show issues ready to work
bd show <id> --json                   # Full issue details
bd create "..." -t task -p 2 --json
bd update <id> --claim --json         # Atomically claim work
bd close <id> --json
bd dep add <issue> <depends-on>
bd export -o .beads/issues.jsonl        # Refresh the compatibility export read by bv
```

### Workflow Pattern

1. **Triage**: Run `bv --robot-triage` to find the highest-impact actionable work
2. **Verify**: Check the selected tracker's `show`/`ready` output before claiming
3. **Claim**: Use `br update <id> --claim --json` or `bd update <id> --claim --json`
4. **Work**: Implement the task
5. **Complete**: Use the selected tracker's `close` command
6. **Refresh for bv**: Run `br sync --flush-only` or the `bd export` command above so the JSONL export is current

### Key Concepts

- **Dependencies**: Issues can block other issues. `br ready --json` and `bd ready --json` show unblocked work.
- **Priority**: P0=critical, P1=high, P2=medium, P3=low, P4=backlog (use numbers 0-4, not words)
- **Types**: task, bug, feature, epic, chore, docs, question
- **Blocking**: Use `br dep add <issue> <depends-on>` or `bd dep add <issue> <depends-on>` to add dependencies

### Git Policy

Tracker commands do not grant permission to commit or push application code. Follow this repository's own git and tracker instructions before staging, committing, syncing, or pushing. If the repository says "commit only when asked," that rule overrides any generic workflow advice.

<!-- end-bv-agent-instructions -->
