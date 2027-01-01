import { assert } from "assertcheck";
import type { PostStatus } from "#lib/server/db";

export type LibraryPost = {
  id: number;
  title: string;
  status: PostStatus;
  updated_at: string;
  wordCount: number;
};
export type LibraryFilter = "All" | PostStatus;

export function filterLibrary(
  posts: LibraryPost[],
  filter: LibraryFilter,
  search: string,
): LibraryPost[] {
  const needle = search.trim().toLocaleLowerCase();
  return posts.filter(
    (post) =>
      (filter === "All" || post.status === filter) &&
      post.title.toLocaleLowerCase().includes(needle),
  );
}

export function paginateLibrary<T>(posts: T[], page: number, pageSize: number): T[] {
  assert.integer(page, "page must be an integer");
  assert.withinRange(page, 1, Number.MAX_SAFE_INTEGER, "page must be positive");
  assert.includes([3, 5, 10], pageSize, "pageSize must be 3, 5, or 10");
  return posts.slice((page - 1) * pageSize, page * pageSize);
}

export function toggleVisibleSelection(selected: number[], visible: number[]): number[] {
  const visibleSet = new Set(visible);
  const alreadySelected = visible.length > 0 && visible.every((id) => selected.includes(id));
  return alreadySelected
    ? selected.filter((id) => !visibleSet.has(id))
    : [...new Set([...selected, ...visible])];
}
