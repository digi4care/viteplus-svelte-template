# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).
The current version is defined in `package.json` (`0.1.0`).

Versions below `1.0.0` indicate initial development: per SemVer, anything may
change at any time and the public API is not considered stable.

## [Unreleased]

### Added

- Added article-specific tone and writing guidelines with SQLite schema-v5 persistence and global-default inheritance, plus accessible insert/slash/block menus and selection actions for the schema-v4 plain-text editor. Assistant preference guidance and inline text formatting remain explicitly deferred.
- Added a real-data Home overview with saved-document word totals, recent articles, and a continue-last-draft action. ACP clients now hold identity/note/active only, and route invocation settings drive live ACP `initialize` and `session/new` discovery. SQLite v1 databases migrate to v2 without changing posts or schema-v3 documents.
- Added durable ACP client and route CRUD, global AI defaults, and per-article AI overrides in SQLite, with a Settings surface. Route verification performs live ACP discovery with an explicit unverified fallback; settings routes do not change the proposal writer's existing `omp` invocation.
- Added [`docs/traceability-2026-12-28.md`](./docs/traceability-2026-12-28.md), recording the day's product decisions, work items, Beads status, current validation evidence, and open items.
- Added [`docs/acp-clients-design.md`](./docs/acp-clients-design.md) as the
  canonical design for generic ACP clients, route-based AI settings, capability
  verification, tool-free proposals, and durable SQLite persistence.
- `assertcheck@0.9.2` devDependency for contract-first assertions in new
  TypeScript code and hardening of existing code (see `AGENTS.md`).
- MIT license: added the `LICENSE` file (SPDX MIT text, `Copyright (c) 2026
  Digi4Care`); the project is licensed under the MIT License.
- Added an AI rewrite proposal flow to the post editor: select paragraph and
  heading blocks individually or with select all/none, enter an instruction,
  and request a single text-only proposal. The proposal is inert and clearly
  marked as not applied, showing the current and proposed text for each
  selected block; only an explicit accept applies the selected changes
  through a version- and scope-validated endpoint, while reject discards the
  proposal without changing the document. A proposal becomes stale once the
  document changes and can no longer be accepted.
- Added a responsive shell with mobile Home, Projects, and About navigation
  and a theme control at the right; the desktop header adapts to larger
  screens, and the theme panel stays within the viewport.

### Changed

- Reskinned the iteration-1 application shell and Articles surface using the mock's layout and theme-token direction, while keeping the app's real routes and data behavior.
- Generalized the AI proposal writer around ACP JSON-RPC over stdio, with a
  replaceable peer configuration and `omp` retained as the default peer.
- Updated dependencies within the current majors: SvelteKit 3.5.0, Svelte
  5.60.2, `@sveltejs/vite-plugin-svelte` 7.3.3 and pnpm 12.27.0.

- The Quick Start command now targets the intended future repository
  `https://github.com/digi4care/viteplus-svelte-template`
  (`vp create github:digi4care/viteplus-svelte-template`, scaffolding into
  `./viteplus-svelte-template`). The repository has not been created yet, so
  the command is not usable until it is published; it replaces the
  previously documented owner/repository reference.
- Switched the SvelteKit adapter from `@sveltejs/adapter-node` to
  `@sveltejs/adapter-static`: the app is fully prerendered and the static
  output under `build/` is deployed to GitHub Pages by the existing
  `web.yml` workflow. Base path and prerender/SSR settings are unchanged.
- Reworked the dashboard and editor workflow: clicking a draft title on the
  dashboard reopens the existing draft; the empty state offers a **New
  draft** action and the header action is shown only when drafts exist, so
  there is a single primary action when no drafts exist; draft timestamps
  are shown in human-readable form and the raw `#id` chip was removed.
- Replaced the placeholder navigation and footer with a neutral **Posts**
  brand and navigation that marks the active page.
- Reordered the post editor so the document blocks come before the AI
  rewrite controls, the block labels stay accessible while hidden
  visually, and the text areas start at three rows and grow with their
  content. The proposal **Accept** / **Reject** actions now sit above the
  proposed-changes diff, so the decision comes before the per-block
  comparison.
- Set the app wordmark to **AI Content Writer** and rewrote the dashboard
  subtitle to "Create, review, and organize your drafts.", describing
  draft management without implying a publishing step.

### Deprecated

### Removed

- Obsolete "no license" notes: the repository now ships a `LICENSE` file
  under the MIT License.

### Fixed

- Trimmed `mcp.json` to the two working, free MCP servers: `svelte` (the
  official `bunx @sveltejs/mcp` invocation) and `shadcn-svelte` (entry
  unchanged); the paid/nonworking entries — including a remote server with
  an invalid transport field and a `vp mcp` entry (the `vp` CLI has no `mcp`
  command) — were removed.
- Fixed a visible fallback-font flash on homepage refresh while keeping text visible during font loading.
- The saved theme selection is now shown correctly from the start and remains consistent after reload.

### Security
