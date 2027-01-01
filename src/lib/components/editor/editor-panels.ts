import { assert } from "assertcheck";

export type EditorDrawer = "overview" | "inspector";
export type OverviewTab = "insert" | "list" | "outline";
export type InspectorTab = "page" | "block";

export function toggleEditorDrawer(
  current: EditorDrawer | null,
  requested: EditorDrawer,
): EditorDrawer | null {
  return current === requested ? null : requested;
}

/**
 * Index to focus next inside a drawer, wrapping at both ends.
 * Returns null when the drawer contains no focusable elements.
 */
export function drawerFocusTarget(
  focusableCount: number,
  activeIndex: number,
  shiftKey: boolean,
): number | null {
  assert.integer(focusableCount, "Focusable count must be an integer");
  assert.greaterOrEqual(focusableCount, 0, "Focusable count cannot be negative");
  if (focusableCount === 0) return null;
  assert.integer(activeIndex, "Active index must be an integer");
  assert.greaterOrEqual(activeIndex, 0, "Active index cannot be negative");
  assert.less(activeIndex, focusableCount, "Active index must be within the focusable list");
  if (shiftKey) return activeIndex === 0 ? focusableCount - 1 : activeIndex - 1;
  return activeIndex === focusableCount - 1 ? 0 : activeIndex + 1;
}
