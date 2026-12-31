# VitePlus + SvelteKit Starter Template

**A TypeScript + Vite+ + SvelteKit + Tailwind CSS starter, published at
[`digi4care/viteplus-svelte-template`](https://github.com/digi4care/viteplus-svelte-template)
for scaffolding with the Vite+ CLI.**
One config file, one CLI: SvelteKit 3 with Svelte 5 runes, strict TypeScript,
Tailwind CSS v4, Vitest, lint, format and typecheck — all driven by the
Vite+ (`vp`) toolchain instead of a pile of separate tools.

[![Quick Start](https://img.shields.io/badge/Quick_Start-06B6D4?style=for-the-badge&logoColor=white)](#-quick-start)
[![Features](https://img.shields.io/badge/Features-D98324?style=for-the-badge&logoColor=white)](#-features)
[![Architecture](https://img.shields.io/badge/Architecture-0D1117?style=for-the-badge&logoColor=white)](#-architecture)
[![Deploy](https://img.shields.io/badge/Deploy-22C55E?style=for-the-badge&logoColor=white)](#️-deploying-to-github-pages)

![Svelte](https://img.shields.io/badge/Svelte-5-FF3E00?style=flat-square&logo=svelte&logoColor=white)
![SvelteKit](https://img.shields.io/badge/SvelteKit-3-FF3E00?style=flat-square)
![Vite+](https://img.shields.io/badge/Vite+-1.9-646CFF?style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-12.27-F69220?logo=pnpm&logoColor=white)
![Node](https://img.shields.io/badge/Node-26.14-339933?style=flat-square&logo=node.js&logoColor=white)

---

## 📑 Table of Contents

**Getting Started**

- [✨ Features](#-features)
- [🧠 Architecture](#-architecture)
- [🚀 Quick Start](#-quick-start)
- [🎮 Development Workflow](#-development-workflow)

**Operations**

- [⚙️ Deploying to GitHub Pages](#️-deploying-to-github-pages)
- [🧱 Project Structure](#-project-structure)
- [🔧 Configuration](#-configuration)

**Reference**

- [💡 Design Decisions](#-design-decisions)
- [⚠️ Known Limitations](#️-known-limitations)
- [🔖 Versioning](#-versioning)
- [📜 License](#-license)
- [📚 Use Cases, Research & Docs](#-use-cases-research--docs)

---

## ✨ Features

### 🧰 Vite+ unified toolchain

Dev server, build, format, lint, typecheck, tests and tasks all run through
the single global `vp` CLI — built on Vite (via `@voidzero-dev/vite-plus-core`),
Vitest, Oxfmt and Oxlint.

### ⚡ Svelte 5 runes

Runes mode is forced on all application code by `dynamicCompileOptions` in
`vite.config.ts`, so no legacy `$:` reactive syntax slips in.

### 🎨 Tailwind CSS v4

CSS-first configuration: the `@tailwindcss/vite` plugin plus a single
`@import "tailwindcss"` in `src/app.css` — no `tailwind.config` or PostCSS file.

### 🟦 Strict TypeScript

`strict`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly` and more
in `tsconfig.json`; `lang="ts"` on every script block. TypeScript only — no new
`.js` sources.

### 🧪 Test layers

The default `vp test` suite includes `src/lib/theme.test.svelte.ts` for theme
preference helpers and `src/routes/page.test.svelte.ts` for the Svelte-state
`sum` export and SSR document title. `src/lib/components/bottom-controls.test.svelte.ts`
checks SSR-rendered navigation and theme markup; `src/lib/components/bottom-controls.keyboard.test.svelte.ts`
checks keyboard interaction in jsdom. The suite has SSR markup and jsdom
interaction coverage, but no end-to-end automation. The short-content browser
fixture at `src/lib/test/short-content-shell.html` is developer-only QA and is
not run by the default `vp test`.

The default test command is unchanged: `pnpm test` runs the `test` script
(`vp test`). The theme-panel placement Oracle pilot is separate:

```sh
pnpm run test:oracle
pnpm run test:oracle:gaps
```

The Oracle suite tests the pure-TypeScript theme-panel placement helper's
numeric behavior. It does not test DOM measurement or rendered Svelte behavior.
Its approved placement laws are: choose below when the trigger center ≤ the
viewport midpoint, otherwise choose above; use the preferred side when its
available space is at least `panelHeight`; otherwise choose the side with more
room, breaking ties above. `maxPanelHeight` is the available space on the
chosen side.

The Oracle owner suite passed 80/80 under fixed seed `20261209`. The gap report
for that seed is recorded in
[`reports/oracle-gaps/theme-selector-placement-20261209/summary.md`](./reports/oracle-gaps/theme-selector-placement-20261209/summary.md),
with structured results in the adjacent `results.json`: 10 mutants, 9 killed,
1 remaining gap, 0 crashed, 0 unowned and 0 TypeScript diagnostics.

The remaining `extra-work` gap is performance-only: changing `===` to `!==`
left placement unchanged while increasing site evaluations from 480 to 489
(1.019×). This is not an approved performance law or a placement correctness
failure. The Oracle covers numeric placement for valid in-viewport inputs.
Exit code 0 means the gap run completed, not that it found zero gaps.

### 📄 Prerender + SSR out of the box

`src/routes/+layout.ts` sets `prerender = true` and `ssr = true`; the static
adapter fully prerenders the app and writes the static output to `build/`
with precompressed assets, ready for the GitHub Pages workflow.

### 🤖 AI rewrite proposals

The post editor can request a text-only AI rewrite proposal for the blocks
you select. Every paragraph and heading block has a selection control, with
**Select all** / **Select none** shortcuts; type an instruction and choose
**Rewrite selected blocks**. Generation requires a saved document and only
one proposal can be active at a time — review or reject the current proposal
before generating another.

A proposal is inert and labelled as not applied: for each selected block it
shows the current and proposed text side by side, and nothing in the
document changes until you explicitly choose **Accept**. Accepting applies
only the proposed blocks through an endpoint that re-validates the document
version and the target blocks, so a conflicting change is rejected instead
of silently applied; **Reject** discards the proposal without touching the
document. If the document changes after a proposal was generated, the
proposal is marked stale and cannot be accepted — reject it and generate a
new one.

On the server, the current document is loaded as context and generation runs
through a tool-free ACP writer subprocess over JSON-RPC on stdio. The current
implementation uses the locally installed `omp` CLI as its configured peer,
with an `acp` subcommand and a 120-second timeout; this is an implementation
example, not a product-level backend requirement. ACP clients are intended to
be generic and replaceable; see [`docs/acp-clients-design.md`](./docs/acp-clients-design.md).
Unexpected writer failures surface as a generic error message rather than raw
process diagnostics.

### 🚧 Product boundaries

Draftroom is a local-first writing tool. Publishing, multi-user sharing,
cloud sync and version history are permanent non-goals: drafts stay on this
device, proposals are inert until accepted, and the document version counter
exists only to detect conflicting edits — it is not a user-facing history.
Removing a client or route asks for confirmation and discloses which
articles fall back to the global default, and at least one effectively
active route (on an active client) must always remain.

---

## 🧠 Architecture

Everything is configured in a single file: `vite.config.ts` holds the Vite+
config keys (`lint`, `fmt`, `staged`, `test`) alongside the SvelteKit plugin,
the adapter and the base path. There is intentionally no `.eslintrc`,
`prettier.config` or `svelte.config.js` — extra config files fight the toolchain.

A request (or prerender) flows through the SvelteKit route files:

```
vp dev / vp build
  └─ vite.config.ts        Vite+ config: tailwindcss() + sveltekit() plugins,
                           │            adapter-static, paths.base, lint/fmt/staged/test
                           ▼
     src/app.html          SvelteKit HTML shell
                           ▼
     src/routes/+layout.ts     prerender = true, ssr = true
                           ▼
     src/routes/+layout.svelte app.css, favicon, {@render children()}
                           ▼
     src/routes/+page.svelte   page UI + module-exported logic (e.g. sum()),
                               tested by colocated page.test.svelte.ts
```

State is component-local Svelte 5 runes (`$state`, `$props`) — no router, store
or data-fetching libraries are added on top of SvelteKit. Testable logic lives
in `<script lang="ts" module>` exports and is imported directly by tests.

---

## 🚀 Quick Start

Install the Vite+ CLI once (see the
[installation guide](https://viteplus.dev/guide/#install-vp-globally)), then scaffold a
project from this public repository:

```sh
# create a new project from the GitHub template
# (scaffolds into the ./viteplus-svelte-template directory)
vp create github:digi4care/viteplus-svelte-template

# move into the created project and install dependencies
cd viteplus-svelte-template
vp install

# start the dev server
vp dev
```

> [!NOTE]
> The source repository is
> `https://github.com/digi4care/viteplus-svelte-template`.

pnpm is the pinned package manager (`pnpm@12.27.0`); the
`prepare` script runs `vp config` after install.

---

## 🎮 Development Workflow

Commands run through `vp`; pnpm equivalents live in `package.json`:

| Command                     | What it does                                                                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `vp dev`                    | Start the development server                                                                                                 |
| `vp check`                  | Format, lint and typecheck (`vp check --fix` to auto-fix — this is what CI and pre-commit run)                               |
| `vp test` / `pnpm test`     | Run the default suite: theme-preference helpers, `sum` logic, SSR title and nav/theme markup tests, and jsdom keyboard tests |
| `pnpm run test:oracle`      | Run the pure-TypeScript theme-panel placement Oracle suite (numeric behavior only)                                           |
| `pnpm run test:oracle:gaps` | Run the fixed-seed Oracle mutation-gap analysis; see the report linked above                                                 |
| `pnpm build`                | `vp check && vp build` — check, then production build to `build/`                                                            |
| `vp preview`                | Preview the production build locally                                                                                         |
| `vp run <name>`             | Run a `package.json` script or `vite.config.ts` task (built-in `vp` commands win over same-named scripts)                    |
| `vpx <file>`                | Run a one-off TypeScript file — do not add `tsx` or `ts-node`                                                                |
| `vp env doctor`             | Diagnose setup/runtime/package-manager problems (include its output when asking for help)                                    |

Happy path for a change: edit → `vp check --fix` → `vp test` → `vp build` —
the same ordering CI uses (`vp install` → `vp check --fix` → `vp test` →
`vp build`).

**Dependency updates.** Run updates via `npm-check-updates` per its own
instructions, then `vp install`, `vp check --fix`, `vp test` and `vp build`;
resolve every warning, error and notice before treating new versions as good.

---

## ⚙️ Deploying to GitHub Pages

Two workflows in `.github/workflows/` handle shipping:

- **`ci.yml`** — on every PR and push to `main`, `master` or `develop`:
  `vp install` → `vp check --fix` → `vp test` → `vp build` (Node 26.14.0).
- **`web.yml`** — runs on every PR and push to `main`, `master` or `develop`,
  and again after CI succeeds; builds and deploys `build/` to the `gh-pages`
  branch, but the deploy step runs only from `main` or `master`.

> [!NOTE]
> The workflow publishes build files to `gh-pages`, but GitHub Pages is
> currently disabled for this repository; the website is not served until
> Pages is enabled in the repository settings.

The production base path (`paths.base = /<package-name>`) exists for exactly
this hosting setup; if you deploy elsewhere, adjust or remove it in
`vite.config.ts`. The `static/` directory (with `.nojekyll`) is copied into the
output as-is. To deploy to a different target, swap the adapter — see the
[SvelteKit adapters docs](https://svelte.dev/docs/kit/adapters).

---

## 🧱 Project Structure

```
├── src/
│   ├── app.html              SvelteKit HTML shell
│   ├── app.css               global styles (@import "tailwindcss")
│   ├── app.d.ts              extend the App namespace for app-wide types
│   ├── lib/                  shared code via the #lib alias (index.ts stub + assets/)
│   └── routes/               SvelteKit routes
│       ├── +layout.ts        prerender = true, ssr = true
│       ├── +layout.svelte    root layout (app.css, favicon, children render)
│       ├── +page.svelte      starter page (UI + module-exported logic)
│       └── page.test.svelte.ts  colocated test of the page module export
├── static/                   served as-is (robots.txt, .nojekyll)
├── vite.config.ts            single source of truth: plugins, adapter, base
│                             path, plus Vite+ lint/fmt/staged/test config
├── tsconfig.json             strict TypeScript, extends $app/tsconfig
├── pnpm-workspace.yaml       catalog pins (vite-plus 1.9.0, vitest 5.1.2, ...)
├── renovate.json             Renovate policy (3-day release age, automerge)
└── .github/workflows/        CI (ci.yml) and gh-pages deploy (web.yml)
```

`src/routes/`, `src/lib/` and `src/app.*` are scaffolds — safe starting
points, not finished features. Shared code imports through the `#lib` subpath
alias (package.json `imports` map); the `$lib` alias also works, and ESM is
used throughout (`"type": "module"`).

---

## 🔧 Configuration

Only one environment variable is read anywhere in the project, in
`vite.config.ts`:

| Variable   | Where            | What it does                                                                                                                                                                                                  | Effective default                      |
| ---------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `NODE_ENV` | `vite.config.ts` | Compared with `===` against the exact string `"development"`. When true, `paths.base` is `""`; when false (including when the variable is unset), `paths.base` is `/<package-name>` taken from `package.json` | unset → treated as not `"development"` |

```ts
// vite.config.ts
const dev = process.env.NODE_ENV === "development";
// ...
paths: {
  base: dev ? "" : `/${pkg.name}`,
},
```

Because the base path comes from `package.json`'s `name`, renaming your
project automatically renames the deployed base path. `.env` and `.env.*`
files are gitignored; env types come from `vite/client`.

---

## 💡 Design Decisions

- **One config file** — lint, format, staged and test behavior all live in
  `vite.config.ts`. Extra config files (`.eslintrc`, `prettier.config`,
  `svelte.config.js`, nested Oxc configs) are deliberately absent because they
  fight the toolchain.
- **Vite+ as the single pre-commit integration point** — `.vite-hooks/pre-commit`
  runs `vp staged`; no competing or parallel pre-commit systems.
- **`clearMocks: false`** in the Vitest config is a deliberate compatibility
  setting so mock call history persists across tests; remove it once tests no
  longer rely on that.
- **Tests import from `vite-plus/test`**, not bare `vitest`, and lint ignores
  `*.test.svelte.ts` files — keep both when adding tests.
- **Renovate waits 3 days** (`minimumReleaseAge`) and only automerges
  non-0.x minor/patch bumps; keep dependency pins exact where it matters.
- **Editor defaults ship in the repo** — `.vscode/settings.json` sets the Oxc
  formatter, format-on-save with `source.fixAll.oxc`, and runs npm scripts
  through `vp`.

---

## ⚠️ Known Limitations

- **Pre-1.0** — the current version is `0.1.0`; per [SemVer](https://semver.org/),
  pre-1.0 versions indicate initial development and anything may change at any
  time.
- **Focused test coverage** — tests cover theme-preference logic and the
  Svelte-state `sum` export; there is no end-to-end suite.
- **Deploy is GitHub Pages-shaped** — the base-path logic and `web.yml` assume
  `https://<user>.github.io/<repo>/` hosting; other targets need adapter and
  base-path changes.

---

## 🔖 Versioning

This project follows [Semantic Versioning](https://semver.org/) and tracks
every release in [CHANGELOG.md](./CHANGELOG.md):

- Versions below `1.0.0` indicate initial development; the public surface is
  not yet stable.
- Merged-but-unreleased changes accumulate under the `[Unreleased]` heading in
  the changelog and are promoted to a dated `X.Y.Z` section on release, where
  `X` (major) is for breaking changes, `Y` (minor) for backwards-compatible
  additions and `Z` (patch) for backwards-compatible fixes.
- The version in `package.json` (`0.1.0`) is the single source of truth and is
  bumped only as part of a release.

---

## 📜 License

This project is licensed under the [MIT License](./LICENSE).

[![License: MIT](https://img.shields.io/badge/License-MIT-0D1117?style=for-the-badge)](./LICENSE)

---

## 📚 Use Cases, Research & Docs

External references for building on this stack. These are pointers to
upstream projects and documentation — they are not features of this template,
and nothing listed here is a bundled dependency.

- Runed (utilities for Svelte runes) — https://github.com/svecosystem/runed
- Runed documentation — https://github.com/svecosystem/runed/tree/main/sites/docs
- Svelte documentation (LLM-friendly) — https://svelte.dev/docs/svelte/overview/llms.txt
- SvelteKit introduction (LLM-friendly) — https://svelte.dev/docs/kit/introduction/llms.txt
- Svelte CLI documentation (LLM-friendly) — https://svelte.dev/docs/cli/overview/llms.txt
- Vite+ documentation (LLM-friendly) — https://viteplus.dev/llms.txt
- Vite+ full documentation (LLM-friendly) — https://viteplus.dev/llms-full.txt
- Svelte AI: pi-plugin (LLM-friendly) — https://svelte.dev/docs/ai/pi-plugin/llms.txt
- Svelte AI: skills (LLM-friendly) — https://svelte.dev/docs/ai/skills/llms.txt
- Svelte AI: overview (LLM-friendly) — https://svelte.dev/docs/ai/overview/llms.txt
- Tailwind CSS — https://github.com/tailwindlabs/tailwindcss
- Docker documentation (LLM-friendly) — https://docs.docker.com/llms.txt
- Docker full documentation (LLM-friendly) — https://docs.docker.com/llms-full.txt
- Testcontainers workshop (LLM-friendly) — https://testcontainers.gitbook.io/workshop/llms.txt
- shadcn-svelte documentation (LLM-friendly) — https://shadcn-svelte.com/llms.txt
- shadcn-svelte full documentation (LLM-friendly) — https://mintlify.com/huntabyte/shadcn-svelte/llms.txt
