# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).
The current version is defined in `package.json` (`0.1.0`).

Versions below `1.0.0` indicate initial development: per SemVer, anything may
change at any time and the public API is not considered stable.

## [Unreleased]

### Added

- Application undo/redo (D-09/OQ-17): a per-article, session-only history for block insert, delete, convert, move, reorder, heading-level, task, table and image edits, text/mark edits (coalesced per block) and proposal Accept. Toolbar Undo/Redo buttons plus Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z / Ctrl+Y; the stack resets on article switch.

### Fixed

- PR #18 recovery programme (see `docs/pr18-recovery-plan.md`): CI install now succeeds by explicitly denying the `assertcheck` postinstall in `pnpm-workspace.yaml`; unsafe link schemes (`javascript:`, `data:`, protocol-relative) and unsafe CSS colours are rejected at parse, serialization, document validation, stored-document load and rendering; ACP peers are spawned with a minimal allowlisted environment (route `env` only, dangerous keys dropped) and `omp` routes always keep their tool-free flags; the effective model is sent as `modelId` in `session/new` and thinking/mode as prompt steering; proposal accept now consumes a server-issued single-use `proposalId` instead of trusting client-supplied proposals, and table/divider/image blocks are rejected as non-editable proposal targets; ACP output buffers are capped at 1 MiB.

### Added

- Added an end-to-end test proving proposal generation through the real `/proposal` path: a fake ACP peer is seeded as a configured route via the Settings API, the editor generates and accepts a proposal, and the persisted document is asserted — no fetch mocking.
- Extended passage scope to unordered, ordered and task lists: ranges can span item boundaries, Accept preserves marks and checked state of untouched items, and textarea selections in markdown source are mapped back to plain-text offsets. Tables remain whole-block scope.
- Added verified-capability model/thinking selects with live ACP discovery in the article Inspector (unverified routes keep labelled free-text values), tone presets in Settings and the article tone dialog, note-anchor balloons with orphan notes kept visible in the Inspector, and removal confirmations for clients/routes that disclose remapped articles and refuse to leave zero effectively active routes.
- Added passage scope and an AI assistant modal to the editor: selecting text in a paragraph, heading, quote or code block (at least three normalised characters) opens a floating selection bar (formats, link, colours, emoji picker, flag, Ask AI) and a persistent scope chip; proposals are generated for exactly that passage and Accept replaces only the selected range while preserving unchanged inline formatting. Proposal generation now runs through the effective AI route (per-article override, then global, then default/first active) with its command, arguments and environment, and includes tone/guidelines in the prompt only when the per-article tone override is on.
- Added a rendered paper canvas to the editor: blocks display as article text (H1–H6, quotes, lists, task lists, code, tables and image placeholder cards) with inline marks (bold, italic, strike, code, links and colours) rendered from the v5 segment model. Clicking a block opens an editor whose mark toolbar edits the underlying markdown source, so marks survive save and reload; a gutter `+` button inserts a paragraph below a block.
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

- Iteration 1 layout foundation: editor panels are sticky and internally scrollable at ≥1360px and become focus-trapped, scroll-locked drawers below it; the editor toolbar wraps at 1360px; Home KPIs go 1→2→3→5 columns with a single column on phones; Settings renders two panes at ≥960px; the sidebar Editor link opens the last loaded article (or a new draft).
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
