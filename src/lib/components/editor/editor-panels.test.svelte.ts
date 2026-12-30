import { describe, expect, it } from "vitest";
import { toggleEditorDrawer } from "./editor-panels";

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
