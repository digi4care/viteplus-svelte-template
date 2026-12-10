import { expect, test } from "vite-plus/test";
import { sum } from "#lib/sum";
import HomePage from "./+page.svelte";
import { render as renderServer } from "svelte/server";

test("Multiplier", () => {
  let count = $state(0);
  let summed = sum(() => count, 1);
  expect(summed.value).toEqual(1);
  count = 9;
  expect(summed.value).toEqual(10);
});

test("home page title is included in server-rendered head", () => {
  const { head } = renderServer(HomePage);
  expect(head).toContain("<title>VitePlus + SvelteKit</title>");
});
