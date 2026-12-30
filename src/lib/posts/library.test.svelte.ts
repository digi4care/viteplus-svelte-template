import { expect, test } from "vite-plus/test";
import {
  filterLibrary,
  paginateLibrary,
  toggleVisibleSelection,
  type LibraryPost,
} from "./library";

const posts: LibraryPost[] = Array.from({ length: 11 }, (_, index) => ({
  id: index + 1,
  title: `Article ${index + 1}`,
  status: index % 2 === 0 ? "Draft" : "Ready",
  updated_at: "2026-12-29T00:00:00.000Z",
  wordCount: index,
}));

test("status filters and search operate on persisted post fields", () => {
  expect(filterLibrary(posts, "Draft", "")).toHaveLength(6);
  expect(filterLibrary(posts, "Ready", "Article 2").map((post) => post.id)).toEqual([2]);
  expect(filterLibrary(posts, "In review", "")).toEqual([]);
});

test("pagination supports the available page sizes", () => {
  expect(paginateLibrary(posts, 2, 5).map((post) => post.id)).toEqual([6, 7, 8, 9, 10]);
  expect(paginateLibrary(posts, 2, 3)).toHaveLength(3);
  expect(paginateLibrary(posts, 2, 10)).toHaveLength(1);
});

test("select all visible toggles only the visible page", () => {
  expect(toggleVisibleSelection([1, 5], [2, 3])).toEqual([1, 5, 2, 3]);
  expect(toggleVisibleSelection([1, 2, 3, 5], [2, 3])).toEqual([1, 5]);
});
