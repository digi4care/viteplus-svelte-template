import { expect, test } from "vite-plus/test";
import { render } from "svelte/server";
import ThemeSelector from "./ThemeSelector.svelte";
import BottomControlsHarness from "../test/BottomControlsHarness.svelte";
import type { ThemeMode } from "#lib/theme";

const themeOptions: { value: ThemeMode; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

test("workspace shell renders real navigation and theme semantics", () => {
  const layoutMarkup = render(BottomControlsHarness, { props: { pathname: "/posts" } }).body;
  expect(layoutMarkup).toMatch(/<aside\b[^>]*aria-label="Primary navigation"/);
  expect(layoutMarkup).toMatch(/<nav\b[^>]*aria-label="Workspace"/);
  expect(layoutMarkup).toMatch(/class="workspace-brand" href="\/">[\s\S]*?Draftroom[\s\S]*?<\/a>/);
  expect(layoutMarkup).toMatch(/href="\/posts"[\s\S]*?Articles/);
  expect(layoutMarkup).toMatch(/aria-current="page"/);
  expect(layoutMarkup).not.toMatch(/href="#/);
  expect(layoutMarkup).toMatch(/Choose color theme/);

  const themeMarkup = render(ThemeSelector, {
    props: { theme: "system", options: themeOptions, onchange: () => {} },
  }).body;
  const trigger = themeMarkup.match(/<button\b[^>]*>/)?.[0] ?? "";
  expect(trigger).toMatch(/\baria-label="Choose color theme"/);
  expect(trigger).toMatch(/\baria-expanded="false"/);

  const panel = themeMarkup.match(/<fieldset\b[^>]*>[\s\S]*?<\/fieldset>/)?.[0] ?? "";
  const triggerControls = trigger.match(/\baria-controls="([^"]+)"/)?.[1];
  const panelId = panel.match(/<fieldset\b[^>]*\bid="([^"]+)"/)?.[1];
  expect(triggerControls).toBeTruthy();
  expect(panelId).toBe(triggerControls);
  expect(panel.match(/<fieldset\b[^>]*>/)?.[0]).toMatch(/\bhidden(?:=""|\s|>)/);
  expect(panel).toMatch(/<legend\b[^>]*>Theme mode<\/legend>/);

  const options = [...panel.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/g)].map((match) => ({
    markup: match[1] ?? "",
    name: (match[1] ?? "").replace(/<[^>]*>/g, "").trim(),
  }));
  expect(options.map(({ name }) => name)).toEqual(["System", "Light", "Dark"]);
  expect(options[0]?.markup).toMatch(
    /<input\b(?=[^>]*\btype="radio")(?=[^>]*\bname="theme")(?=[^>]*\bvalue="system")(?=[^>]*\bchecked(?:=""|\s|>))[^>]*>/,
  );
  expect(options[1]?.markup).not.toMatch(/\bchecked(?:=""|\s|>)/);
  expect(options[2]?.markup).not.toMatch(/\bchecked(?:=""|\s|>)/);
});
