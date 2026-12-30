# Repository Guidelines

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

- **Product & sources of truth:** Draftroom is a local-first AI content
  writer (articles/blocks, inert AI rewrite proposals the author accepts or
  rejects, notes/review scope, clients/routes/AI settings). The mock at
  `docs/ai-content-writer-full-prototype.html` is a visual example with
  fake/sample data only — never promote its fixtures, timers, sample
  models/routes, or session-only behaviour into product requirements.
  Behavioural truth is `docs/product-graph/draftroom-product-graph-proposal.md`
  (28 surfaces `S-…`, 109 flows `F-…`, 84 requirements `REQ-…`, 28 open
  questions `OQ-…`, 12 undecided decision points `D-…`); cite the relevant
  IDs when implementing or changing a surface. Backend design (2026-12-28): ACP is the
  universal protocol (JSON-RPC over stdio), and any ACP peer may be configured
  as a client; see [`docs/acp-clients-design.md`](docs/acp-clients-design.md)
  and the [2026-12-28 traceability record](docs/traceability-2026-12-28.md)
  for the canonical model, settings cascade, capability discovery and SQLite
  persistence decisions. The current implementation peer is `omp`, not a
  product-level default or lock-in. Historical single-peer decisions in
  `docs/draftroom-next-step-design.md` and `docs/draftroom-hax-design.md` are
  superseded; retain their tables as history only.

- **Mandatory agent skills (must, not suggestions):** Read the skill's
  `SKILL.md` before starting the matching work. Project-local skills live
  in `.agents/skills/`; global ones in `~/.agents/skills/`.
  - **Always:** `sveltekit-best-practices` and `typescript-best-practices`
    for any SvelteKit/TypeScript change.
  - **assertcheck — mandatory for TypeScript:** `assertcheck-new` (contract
    first, guards before logic) for new functions/modules/handlers;
    `assertcheck-existing` (scanner + `--diff`, prove-before-you-assert)
    when modifying, auditing or refactoring existing TypeScript. Silent
    failures (`if (!x) return`, swallowed `catch`, unguarded env/DB/record
    access, `x!`, unchecked casts) are forbidden. `assertcheck@0.9.2` is a
    devDependency (added 2026-12-28; record the addition in
    `CHANGELOG.md` under `[Unreleased]`).
  - **Headless components — mandatory for reusable/interactive behaviour:**
    `headless-component-architecture` for editor controls, theme selector,
    panels/tabs/menus/modals and the proposal flow: behaviour, state
    ownership and accessibility in a headless core, presentation only via
    Tailwind theme-variable utilities. Not for styling-only or one-off
    presentational markup.
  - **MCP — mandatory via `hax-mcp`:** discover with `hax-mcp servers` /
    `hax-mcp tools <server>` / `hax-mcp show …` before calling; never
    guess tool names. `codebase-memory-mcp` is the preferred source for
    structure, callers/callees and impact when the project is indexed
    (indexing itself is a state change — confirm first; do not use its
    `index_repository`/`delete_project` casually). Use `context7` /
    `deepwiki` for upstream Svelte/Vite+ documentation instead of
    guessing APIs. `svelte` (4 tools: documentation, `svelte-autofixer`,
    …) and `shadcn-svelte` (6 tools) are registered in `hax-mcp` (added
    2026-12-28, matching `mcp.json`) and are mandatory for Svelte/shadcn
    questions; if `hax-mcp tools` does not list them, register them
    first instead of claiming they were used.
  - **Required when applicable:** `repo-bootstrap` / `repo-planner`
    (reconnaissance and planning); `spec-locked-tdd` /
    `test-driven-development` for behaviour changes, `oracle-testing` for
    the theme-placement Oracle suite; `e2e-testing-patterns` plus
    `agent-browser` or `bowser` for browser verification;
    `clean-architecture` / `clean-code` / `defensive-programming` for
    structural changes; `api-design-principles` for endpoints;
    `ddia-systems` for SQLite/schema decisions; `systematic-debugging`
    for failures; `fallow` for staged analysis; `beads-rust` /
    `bead-triage` for tracker work; `information-curator` for
    evidence-traceable research; `floorplan` for codebase mapping.
  - **Design skills — mandatory for layout/UI work:** `refactoring-ui`
    (hierarchy, spacing, colour, depth, design tokens) and
    `ux-heuristics` (Nielsen, forms, navigation, focus, accessibility)
    for every mock → Tailwind theme-variable port (theme variables only,
    light/dark switcher preserved), and `web-typography` whenever fonts
    or type hierarchy are touched. The mock's calm, paper-like principles
    win over generic taste skills: `design-taste-frontend`, `top-design`
    (landing pages, hero/Awwwards effects) and `improve-app`
    (multi-phase UX journey) are **not** mandatory for this app and must
    not override the mock or the product-graph.
  - **Not relevant here — do not force:** marketing/growth skills
    (`create-website`, `hooked-ux`, `predictable-revenue`, `top-design`),
    `worldview-eval`, `container-security-audit`, `nixos-vps-migration`
    and similar unless the task explicitly changes domain.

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
