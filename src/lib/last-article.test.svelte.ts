import { describe, expect, it } from "vitest";
import { resolveEditorHref } from "./last-article";

describe("resolveEditorHref", () => {
  it("opens the last loaded article when a valid id is stored", () => {
    expect(resolveEditorHref("42")).toBe("/posts/42");
  });

  it("falls back to a new draft when nothing is stored", () => {
    expect(resolveEditorHref(null)).toBe("/posts/new");
  });

  it.each(["", "abc", "0", "-3", "1.5", " 7", "7 ", "9007199254740993"])(
    "falls back to a new draft for invalid stored value %j",
    (stored) => {
      expect(resolveEditorHref(stored)).toBe("/posts/new");
    },
  );
});
