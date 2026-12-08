# Menu and Theme Control Design Brief

## Summary

This brief defines a demo-site navigation and theme-control direction while preserving the existing shared header/main/footer shell and page layout. Desktop navigation will be horizontal text in the existing header, with the theme control at the right; mobile navigation will be fixed to the bottom, with Home / Projects / About and the existing theme control at its right end, plus safe-area and content clearance. The three existing theme modes will remain available through one icon button and an anchored chooser panel that adapts to available viewport space. The fictional Home / Projects / About destinations will be real same-page anchors, not new routes. Use explicit props-based variants in existing local components where needed; do not introduce a separate component library now.

## Terms

- **Theme mode:** One of the existing preferences: System, Light, or Dark.
- **Theme control:** The single icon button that indicates the selected theme mode and opens the compact mode chooser.
- **Fictional navigation:** Demo-only Home, Projects, and About links; they do not imply additional routes or product content.
- **Same-page anchor:** A link to a section on the current page rather than a separate route.
- **Safe-area and content clearance:** Space that keeps the fixed mobile navigation clear of device insets and page content.
- **Props-based variant:** An explicit property on an existing local component to select an approved presentation variation.

**Avoid**

- Adding routes, destinations, or page content beyond the three fictional same-page anchors.
- Creating a separate component library as part of this design.
- Replacing the shared header/main/footer shell, changing the existing footer behavior, or otherwise redesigning the page layout.
- Removing any of the System, Light, or Dark modes.
- Treating OpenUI as an equivalent general-purpose static component kit.
- Expanding component variants beyond the approved needs.

## Why

The requested direction is to show a fictional primary navigation for a demo app, so the mobile bottom controls and desktop adaptation can be informed without adding real routes. The existing visible three-radio theme selector should become a compact, single-button control while retaining all three modes. The current shared layout should be preserved: keep its header, main, and footer behavior, and change only what is needed for the navigation and theme controls.

## Locked decisions

None. No question was marked durable.

## Routine choices

- **1. Navigation purpose:** Use fictional primary navigation for a demo app to inform mobile bottom controls and desktop adaptation.
- **2. Theme selector interaction:** Replace the visible System / Light / Dark radio selector with one icon button that opens an anchored panel (not a native select or conventional dropdown); retain all three modes. Place the panel based on available viewport space: it should prefer opening upward from the mobile bottom-navigation trigger and downward from the desktop header trigger, while staying within the viewport. Constrain or allow scrolling only if space is limited. No positioning framework or new dependency is requested.
- **3. Component approach:** Use explicit props-based variants in existing local components where needed. Do not create a separate component library now.
- **4. Fictional labels:** Use Home / Projects / About for a portfolio/demo site.
- **5. Responsive placement:** On desktop, keep horizontal text navigation in the existing header and place the theme icon at the header’s right. On mobile, use a fixed bottom navigation containing Home / Projects / About, with the existing theme icon at its right end; do not leave the toggle in the mobile header.
- **6. Theme icon and accessibility:** Reflect the selected mode with a sun for Light, moon for Dark, and monitor for System. Provide an accessible name for the button and labeled options in the panel.
- **7. Mobile bar and footer:** Fix the mobile navigation to the viewport bottom and reserve safe-area and content clearance so it does not cover content. Keep the footer after long content.
- **8. Destinations:** Make Home / Projects / About real same-page anchor sections; do not add routes.

## Verified facts

- The shared layout currently contains a 56px header with a right-aligned `ThemeController`, followed by `main` and a footer. (`src/routes/+layout.svelte:14-25`)
- `ThemeController` defines System / Light / Dark, reads and persists the preference, follows the operating-system setting only in System mode, and sets `data-theme` and `data-theme-mode`. (`src/lib/components/ThemeController.svelte:11-15`)
- `ThemeSelector` is currently a labeled fieldset with three radio options. (`src/lib/components/ThemeSelector.svelte:13-34`)
- `src/app.html` applies theme attributes before hydration. (`src/app.html`)
- The current `+page.svelte` is a centered VitePlus/Svelte starter hero without internal destinations or sections. (`src/routes/+page.svelte`)
- `ThemeSelector` already uses explicit props; there is no separate UI library or established variant convention. (`src/lib/components/ThemeSelector.svelte`; project component setup as reviewed during the grill)

## Risks

- Preserve the existing pre-hydration theme contract and color tokens when changing the control. (`src/app.html`; `src/lib/components/ThemeController.svelte`)
- The anchored panel needs keyboard and focus support, an accessible name for its trigger, and labeled options.
- The fixed mobile bar must not cover page content and must account for the device safe area.
- The existing header must remain readable at narrow widths.
- The navigation destinations are fictional same-page anchors; do not imply that they are separate pages or routes.
- Keep prop variants limited to the approved presentation needs.

## Deferred

- Reconsider shadcn-svelte if broader accessible primitives are needed later. The grill's documentation review found that it adds copied source components and may add dependencies or configuration; the user selected local props-based variants for now.
- OpenUI is not an equivalent alternative for this need: the reviewed documentation described a generative-UI runtime / Svelte binding, not a general static component kit.

## Open threads

None from the completed grill. All eight routine choices were answered; no decision was marked durable.
