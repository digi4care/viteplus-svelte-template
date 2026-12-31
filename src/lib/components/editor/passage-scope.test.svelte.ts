import { describe, expect, it } from "vitest";
import {
  applyPassageReplacement,
  isPassageBlockType,
  isScopeStale,
  isValidPassageRange,
  normalizePassageText,
  passageText,
  scopeFingerprint,
  markdownSelectionToPlain,
} from "./passage-scope";
import type { PostBlock } from "#lib/blocks";

const paragraph: PostBlock = {
  type: "paragraph",
  id: "p1",
  segments: [{ text: "Plain " }, { text: "bold", bold: true }, { text: " tail" }],
};

describe("passage range validation", () => {
  it("accepts a range of at least three normalised characters", () => {
    expect(isValidPassageRange(paragraph, { blockId: "p1", start: 0, end: 5 })).toBe(true);
  });

  it("rejects selections shorter than three normalised characters", () => {
    expect(isValidPassageRange(paragraph, { blockId: "p1", start: 0, end: 2 })).toBe(false);
    expect(isValidPassageRange(paragraph, { blockId: "p1", start: 6, end: 8 })).toBe(false);
  });

  it("rejects out-of-bounds and reversed ranges", () => {
    expect(isValidPassageRange(paragraph, { blockId: "p1", start: 0, end: 999 })).toBe(false);
    expect(isValidPassageRange(paragraph, { blockId: "p1", start: 5, end: 2 })).toBe(false);
    expect(isValidPassageRange(paragraph, { blockId: "p1", start: -1, end: 3 })).toBe(false);
  });

  it("rejects ranges for unknown blocks and non-passage block types", () => {
    expect(isValidPassageRange(paragraph, { blockId: "nope", start: 0, end: 5 })).toBe(false);
    const table: PostBlock = { type: "table", id: "tb", header: [[{ text: "item" }]], rows: [] };
    expect(isValidPassageRange(table, { blockId: "tb", start: 0, end: 4 })).toBe(false);
    expect(isPassageBlockType(table.type)).toBe(false);
    expect(isPassageBlockType("list")).toBe(true);
    expect(isPassageBlockType("heading")).toBe(true);
    expect(isPassageBlockType("code")).toBe(true);
  });

  it("normalises whitespace before measuring length", () => {
    expect(normalizePassageText("  a   b  ")).toBe("a b");
    expect(isValidPassageRange(paragraph, { blockId: "p1", start: 0, end: 5 })).toBe(true);
  });

  it("extracts the selected passage text", () => {
    expect(passageText(paragraph, { blockId: "p1", start: 6, end: 10 })).toBe("bold");
  });
});

describe("scope fingerprint and staleness", () => {
  const blocks = [paragraph];

  it("is stable for the same document and ranges", () => {
    const range = { blockId: "p1", start: 0, end: 5 };
    expect(scopeFingerprint(blocks, [range], 3)).toBe(scopeFingerprint(blocks, [range], 3));
  });

  it("changes when the selected text or version changes", () => {
    const range = { blockId: "p1", start: 0, end: 5 };
    expect(scopeFingerprint(blocks, [range], 3)).not.toBe(
      scopeFingerprint(blocks, [{ ...range, end: 6 }], 3),
    );
    expect(scopeFingerprint(blocks, [range], 3)).not.toBe(scopeFingerprint(blocks, [range], 4));
  });

  it("reports stale when the document version moves on", () => {
    const range = { blockId: "p1", start: 0, end: 5 };
    expect(isScopeStale(scopeFingerprint(blocks, [range], 3), blocks, [range], 4)).toBe(true);
    expect(isScopeStale(scopeFingerprint(blocks, [range], 3), blocks, [range], 3)).toBe(false);
  });
});

describe("applyPassageReplacement", () => {
  it("preserves marks of unchanged prefix and suffix segments", () => {
    const replaced = applyPassageReplacement(
      paragraph,
      { blockId: "p1", start: 0, end: 5 },
      "Replaced",
    );
    expect(replaced).toEqual({
      type: "paragraph",
      id: "p1",
      segments: [
        { text: "Replaced" },
        { text: " " },
        { text: "bold", bold: true },
        { text: " tail" },
      ],
    });
  });

  it("parses the replacement as markdown", () => {
    const replaced = applyPassageReplacement(
      paragraph,
      { blockId: "p1", start: 6, end: 10 },
      "**strong**",
    );
    expect(replaced.type === "paragraph" && replaced.segments).toEqual([
      { text: "Plain " },
      { text: "strong", bold: true },
      { text: " tail" },
    ]);
  });

  it("rejects invalid ranges", () => {
    expect(() =>
      applyPassageReplacement(paragraph, { blockId: "p1", start: 0, end: 1 }, "x"),
    ).toThrow();
    expect(() =>
      applyPassageReplacement(paragraph, { blockId: "other", start: 0, end: 5 }, "x"),
    ).toThrow();
  });
});

describe("list passage scope", () => {
  const list: PostBlock = {
    type: "list",
    id: "l1",
    items: [[{ text: "First " }, { text: "bold", bold: true }], [{ text: "Second item" }]],
  };

  it("accepts ranges spanning item boundaries", () => {
    // "First bold\nSecond item" — range across the newline.
    expect(isValidPassageRange(list, { blockId: "l1", start: 4, end: 13 })).toBe(true);
    expect(passageText(list, { blockId: "l1", start: 4, end: 12 })).toBe("t bold\nS");
  });

  it("replaces within one item and preserves marks of untouched segments", () => {
    const replaced = applyPassageReplacement(list, { blockId: "l1", start: 6, end: 10 }, "**new**");
    expect(replaced).toEqual({
      type: "list",
      id: "l1",
      items: [[{ text: "First " }, { text: "new", bold: true }], [{ text: "Second item" }]],
    });
  });

  it("replaces across items, keeping untouched items verbatim", () => {
    const replaced = applyPassageReplacement(list, { blockId: "l1", start: 10, end: 16 }, "Merged");
    expect(replaced).toEqual({
      type: "list",
      id: "l1",
      items: [
        [{ text: "First " }, { text: "bold", bold: true }],
        [{ text: "Merged" }, { text: "d item" }],
      ],
    });
  });

  it("preserves checked state of untouched task items", () => {
    const tasks: PostBlock = {
      type: "task-list",
      id: "t1",
      items: [
        { text: [{ text: "Done task" }], checked: true },
        { text: [{ text: "Open task" }], checked: false },
      ],
    };
    const replaced = applyPassageReplacement(tasks, { blockId: "t1", start: 10, end: 15 }, "Fresh");
    expect(replaced).toEqual({
      type: "task-list",
      id: "t1",
      items: [
        { text: [{ text: "Done task" }], checked: true },
        {
          text: [{ text: "Fresh" }, { text: "task" }],
          checked: false,
        },
      ],
    });
  });
});

describe("markdownSelectionToPlain", () => {
  const segments = [{ text: "Plain " }, { text: "bold", bold: true }, { text: " tail" }];

  it("maps plain selections before any markup unchanged", () => {
    expect(markdownSelectionToPlain(segments, 0, 5)).toEqual({ start: 0, end: 5 });
  });

  it("maps selections inside a marked segment past its markers", () => {
    // Source: "Plain **bold** tail" — "bold" spans source 8..12, plain 6..10.
    expect(markdownSelectionToPlain(segments, 8, 12)).toEqual({ start: 6, end: 10 });
  });

  it("maps selections after a marked segment back over the markers", () => {
    // Source offset 14 is the space after "**bold**"; plain offset is 10.
    expect(markdownSelectionToPlain(segments, 14, 19)).toEqual({ start: 10, end: 15 });
  });

  it("returns null for selections that land inside markers", () => {
    expect(markdownSelectionToPlain(segments, 6, 7)).toBeNull();
  });
});
