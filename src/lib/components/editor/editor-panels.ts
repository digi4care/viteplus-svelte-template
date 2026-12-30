export type EditorDrawer = "overview" | "inspector";
export type OverviewTab = "insert" | "list" | "outline";
export type InspectorTab = "page" | "block";

export function toggleEditorDrawer(
  current: EditorDrawer | null,
  requested: EditorDrawer,
): EditorDrawer | null {
  return current === requested ? null : requested;
}
