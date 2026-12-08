# Tailwind theme, modes and fonts — implementation plan

## Summary

Convert the starter page from bespoke CSS to Tailwind CSS v4 utilities backed by semantic theme variables. Provide Catppuccin Mocha for dark mode and Catppuccin Latte for light mode, a persistent `system | light | dark` selector, and self-hosted Manrope and Inter fonts preloaded through one small SvelteKit hook. Develop the three increments on separate, sequential feature branches.

This is a plan only. No branch or implementation change is authorized by this document; branch creation, commits, pushes, PRs and merges require the user's explicit approval at the relevant step.

## Terms

- **Theme mode** — the selected preference: `system`, `light`, or `dark`.
- **System mode** — a saved preference that follows the browser's `prefers-color-scheme` value, including live OS changes.
- **Semantic theme token** — a named UI role such as background, surface, text, accent or border, whose value changes with the active palette.
- **Feature branch** — an isolated branch containing one user-visible increment, verified before it is integrated.

## Why

The user asked for a full Tailwind theme-variable conversion, Catppuccin Mocha dark and a light palette, a three-state theme selector, Manrope for all heading tags, Inter for body text, font preloading through hooks, and a KISS middleware-like approach. The user also requested that each feature be developed on its own branch.

The palette wording was corrected during the interview: Catppuccin Latte is the official light flavor; Frappé is a dark flavor. The selected pairing is therefore Mocha dark + Latte light.

## Locked decisions

None. All choices below are routine decisions, not durable architecture records.

## Routine choices

- **Palette:** Catppuccin Mocha for dark mode and Catppuccin Latte for light mode. The official Catppuccin palette lists Latte as light and Frappé, Macchiato and Mocha as dark flavors: https://catppuccin.com/palette/.
- **Fonts:** Manrope for every heading (`h1`–`h6`) and Inter for body text. The actual self-hosted WOFF2 assets and weights must be selected from official font sources and their licenses checked before adding them.
- **Mode control:** a visible, three-option segmented radio group labelled System, Light and Dark, placed in the root layout above page content. Direct selection is preferred to an unlabeled cycle button.
- **Persistence and system preference:** use native `localStorage` and `matchMedia`, following the persistence pattern seen in Runed. Do not add Runed as a dependency unless the user separately changes that decision. Store the selected preference, including `system`; explicit light/dark choices override the OS setting.
- **Tailwind theme:** define semantic CSS variables for UI roles and map them into Tailwind v4 with `@theme inline`. Use utility classes for page styling; keep only genuinely global CSS (font-face declarations, reset/base rules, theme-variable declarations and system media query) in `src/app.css`.
- **No-flash initialization:** use a small synchronous bootstrap in `src/app.html` before generated head styles to apply a saved explicit mode before first paint. In system mode, leave the explicit override unset so CSS follows `prefers-color-scheme`. Keep browser APIs out of shared server modules.
- **Font preload hook:** add one TypeScript `handle` hook in `src/hooks.server.ts`; use `resolve`'s `preload` callback to recognize only the two font assets and preserve existing JavaScript/CSS preload behavior. Keep the fonts in the Vite asset graph so SvelteKit can identify them during prerender.
- **Feature branch order:**
  1. `feature/tailwind-theme-tokens` — palette tokens and full conversion of the current UI.
  2. `feature/theme-mode-toggle` — persistent three-mode selector and early initialization; based on the integrated theme-token branch.
  3. `feature/font-preload` — font variables, local assets and hook; based on the integrated toggle branch.

  Integrate and verify each increment before starting the next branch. Do not create the branches until branch work is explicitly authorized.

## Ordered work

### Branch 1 — `feature/tailwind-theme-tokens`

1. In `src/app.css`, define semantic color variables for the page background, surface, primary and muted text, accent/link, border and interactive states. Map those through Tailwind v4 `@theme inline` so utilities resolve to runtime CSS variables.
2. Define light values from Catppuccin Latte and dark values from Catppuccin Mocha. System mode uses the media query; explicit mode selectors will be wired in Branch 2.
3. Convert the presentational classes in `src/routes/+page.svelte` (`container`, `logos`, `logo`, `plus`, `description`, `links`, `counter`) to Tailwind utilities and semantic token utilities. Remove their obsolete rules from `src/app.css`; preserve branded SVG artwork.
4. Review the rendered page in both palette values and check text/interactive contrast.

### Branch 2 — `feature/theme-mode-toggle`

1. Add the three-option segmented control in the root layout so it is available across routes.
2. Add a small client-side preference controller using native storage and `matchMedia`; default to system, persist explicit choices, and follow live OS changes only in system mode.
3. Add the minimal pre-paint bootstrap in `src/app.html` to avoid a flash when a saved explicit mode differs from the OS preference. Ensure missing/invalid storage values safely fall back to system.
4. Keep request-specific theme preference out of module-level server state. This app is statically prerendered; a SvelteKit server hook cannot read each static-site visitor's local storage at runtime.

### Branch 3 — `feature/font-preload`

1. Add self-hosted Manrope and Inter WOFF2 assets under `src/lib/assets/fonts/`; select only the weights the page uses and verify the source licenses.
2. Declare `@font-face` and Tailwind `--font-heading` / `--font-body` variables in `src/app.css`; apply them globally to heading elements and body text.
3. Add `src/hooks.server.ts` with one `handle` function that preloads these font files during SvelteKit rendering/prerendering. Do not introduce a generic middleware framework or a hook chain for a single responsibility.
4. Inspect the built prerendered HTML to confirm both intended font assets receive preload links and unrelated asset preloads remain intact.

## Acceptance criteria

- **AC-1 — Tailwind conversion:** all current page layout, spacing, typography, color, border and hover styling uses Tailwind utilities; old component-specific CSS rules are removed.
- **AC-2 — Semantic tokens:** all UI color styling uses semantic Tailwind theme tokens; no stray hardcoded UI colors remain. The SVG logos' own brand colors are preserved.
- **AC-3 — Palette:** dark mode uses Catppuccin Mocha and light mode uses Catppuccin Latte.
- **AC-4 — Three modes:** System, Light and Dark are directly selectable; preference survives reload; system mode follows OS changes; explicit choices take precedence.
- **AC-5 — Fonts:** all headings use Manrope and body text uses Inter via Tailwind font variables; the chosen local font files have verified licenses.
- **AC-6 — Preload:** the two used font assets are preloaded in prerender output through the SvelteKit hook; normal JavaScript/CSS preloads remain enabled.
- **AC-7 — SSR and accessibility:** no browser API runs during SSR/prerender; no shared server state leaks between renders; the control has visible labels and keyboard operation.
- **AC-8 — Isolation:** each increment is developed and verified on its own named feature branch; later branches start from the integrated preceding branch, avoiding conflicting edits to `src/app.css`.

## Verification plan

| Criterion | Method                                                      | Oracle and expected evidence                                                                                                                        |
| --------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1–AC-3 | Review plus browser demonstration                           | `src/app.css` has semantic tokens and no obsolete page styling; rendered light/dark colors match the approved palette and remain legible.           |
| AC-4      | Focused tests and browser demonstration                     | Test default/system resolution, explicit overrides, persistence, invalid stored values, and OS changes; verify each control option by keyboard.     |
| AC-5–AC-6 | Build analysis                                              | `vp build` succeeds; prerendered HTML includes font preload links for Manrope and Inter; font-face declarations point at the local licensed assets. |
| AC-7      | `vp check --fix`, `vp test`, `vp build`, and browser review | No type/format/lint errors; tests pass; no SSR/hydration errors or visible theme flash; selector remains keyboard-operable.                         |
| AC-8      | Branch/history inspection at authorized implementation time | One branch per increment with the specified dependency order; no feature work placed on `main`.                                                     |

Project-defined checks are `vp check --fix`, `vp test`, and `vp build`, as documented in `README.md` and the repository instructions. Run the full checks for each completed branch; add focused tests for the new mode behavior and inspect generated output for font preloads. No verification has been performed for this proposed implementation.

## Verified facts

- `src/app.css` currently contains hand-written styles and hardcoded colors; it sets Arial as the body font.
- `src/routes/+page.svelte` uses the listed custom presentational classes; the root layout is `src/routes/+layout.svelte`.
- No `src/hooks.*` file or font assets were present in the inspected source tree.
- `src/routes/+layout.ts` enables prerendering and SSR. The project uses Tailwind CSS v4 through `@tailwindcss/vite` and a CSS-first setup.
- SvelteKit documents that `handle` runs during prerendering and that `resolve` supports a font preload callback with a source filename. Requests for static assets at runtime are not handled by SvelteKit hooks.
- Tailwind v4 documents `@theme inline` for mapping theme utilities to dynamic CSS variables.
- Runed's `PersistedState` is a possible persistence helper, but Runed is not currently a project dependency.

## Risks

- `src/app.html` bootstrap is inline JavaScript. Check any future Content Security Policy before implementation; if inline scripts are disallowed, select an approved alternative before coding.
- Preloading both fonts on every page can increase initial transfer. Limit to the two fonts actually used and avoid unnecessary weights.
- Local storage can be unavailable in restricted browser contexts. Treat that as a system-mode fallback rather than blocking page rendering.
- Theme and preload work must remain prerender-safe; no user preference may be written to shared server state.
- The current Vitest config is colocated and the existing page test covers only one pure helper. New preference logic needs focused behavioral tests rather than source-text checks.

## Deferred

- Creating feature branches, implementing, committing, pushing, opening PRs and merging are not authorized by this plan-only session. Each requires explicit authorization at the appropriate step.
- Font binaries are not selected or downloaded yet; official source and license verification are part of Branch 3.
- No release or GitHub Pages configuration change is included.

## Open threads

None. The palette, font roles/families, persistence approach and toggle presentation have been decided in the Planorama interview.
