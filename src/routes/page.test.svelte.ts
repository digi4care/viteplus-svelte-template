import { expect, test } from "vite-plus/test";
import { sum } from "#lib/sum";
import { load } from "./+page.server";

test("Multiplier", () => {
  let count = $state(0);
  let summed = sum(() => count, 1);
  expect(summed.value).toEqual(1);
  count = 9;
  expect(summed.value).toEqual(10);
});

test("Home loads measurable article metrics", () => {
  const home = load();
  expect(home.totalWords).toBeGreaterThanOrEqual(0);
  expect(home.posts.every((post) => Number.isInteger(post.wordCount))).toBe(true);
  expect(home.draftsInProgress).toBe(home.posts.filter((post) => post.status === "Draft").length);
  expect(home.readyCount).toBe(home.posts.filter((post) => post.status === "Ready").length);
  expect(home.posts).toEqual(
    [...home.posts].sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
  );
});
