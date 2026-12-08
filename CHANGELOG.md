# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).
The current version is defined in `package.json` (`0.1.0`).

Versions below `1.0.0` indicate initial development: per SemVer, anything may
change at any time and the public API is not considered stable.

## [Unreleased]

### Added

- MIT license: added the `LICENSE` file (SPDX MIT text, `Copyright (c) 2026
  Digi4Care`); the project is licensed under the MIT License.
- Added a responsive shell with mobile Home, Projects, and About navigation
  and a theme control at the right; the desktop header adapts to larger
  screens, and the theme panel stays within the viewport.

### Changed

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
