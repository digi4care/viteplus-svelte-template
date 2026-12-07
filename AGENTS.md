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
