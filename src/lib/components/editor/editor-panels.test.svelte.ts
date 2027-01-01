import { describe, expect, it } from "vitest";
import { drawerFocusTarget, toggleEditorDrawer } from "./editor-panels";

describe("editor drawer state", () => {
  it("opens a drawer when none is open", () => {
    expect(toggleEditorDrawer(null, "overview")).toBe("overview");
  });

  it("closes the active drawer when its trigger is selected again", () => {
    expect(toggleEditorDrawer("inspector", "inspector")).toBeNull();
  });

  it("switches directly to the other drawer", () => {
    expect(toggleEditorDrawer("overview", "inspector")).toBe("inspector");
  });
});

describe("drawer focus trap", () => {
  it("moves forward and wraps from the last focusable to the first", () => {
    expect(drawerFocusTarget(3, 0, false)).toBe(1);
    expect(drawerFocusTarget(3, 2, false)).toBe(0);
  });

  it("moves backward and wraps from the first focusable to the last", () => {
    expect(drawerFocusTarget(3, 2, true)).toBe(1);
    expect(drawerFocusTarget(3, 0, true)).toBe(2);
  });

  it("stays on the only focusable element", () => {
    expect(drawerFocusTarget(1, 0, false)).toBe(0);
    expect(drawerFocusTarget(1, 0, true)).toBe(0);
  });

  it("returns null when the drawer has no focusable elements", () => {
    expect(drawerFocusTarget(0, 0, false)).toBeNull();
  });
});
