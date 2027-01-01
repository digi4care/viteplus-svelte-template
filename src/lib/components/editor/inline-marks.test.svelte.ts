import { describe, expect, it } from "vitest";
import { applyInlineMark, blockSourceText } from "./inline-marks";
import type { PostBlock } from "#lib/blocks";

describe("applyInlineMark", () => {
  it("wraps the selection in bold markers and selects the inner text", () => {
    expect(applyInlineMark("hello world", 0, 5, { kind: "bold" })).toEqual({
      value: "**hello** world",
      selectionStart: 2,
      selectionEnd: 7,
    });
  });

  it("removes bold markers when the selection already covers a bold span", () => {
    expect(applyInlineMark("**hello** world", 2, 7, { kind: "bold" })).toEqual({
      value: "hello world",
      selectionStart: 0,
      selectionEnd: 5,
    });
  });

  it("inserts empty bold markers at a collapsed caret", () => {
    expect(applyInlineMark("hello", 5, 5, { kind: "bold" })).toEqual({
      value: "hello****",
      selectionStart: 7,
      selectionEnd: 7,
    });
  });

  it("wraps italic, strike and code selections with their markers", () => {
    expect(applyInlineMark("hello", 0, 5, { kind: "italic" }).value).toBe("*hello*");
    expect(applyInlineMark("hello", 0, 5, { kind: "strike" }).value).toBe("~~hello~~");
    expect(applyInlineMark("hello", 0, 5, { kind: "code" }).value).toBe("`hello`");
  });

  it("unwraps italic, strike and code spans", () => {
    expect(applyInlineMark("*hello*", 1, 6, { kind: "italic" }).value).toBe("hello");
    expect(applyInlineMark("~~hello~~", 2, 7, { kind: "strike" }).value).toBe("hello");
    expect(applyInlineMark("`hello`", 1, 6, { kind: "code" }).value).toBe("hello");
  });

  it("turns a selection into a link with the given URL", () => {
    expect(
      applyInlineMark("click here", 0, 5, { kind: "link", value: "https://example.com" }),
    ).toEqual({
      value: "[click](https://example.com) here",
      selectionStart: 1,
      selectionEnd: 6,
    });
  });

  it("wraps a selection in a colour span", () => {
    expect(applyInlineMark("hello", 0, 5, { kind: "color", value: "#b91c1c" }).value).toBe(
      '<span style="color: #b91c1c">hello</span>',
    );
  });

  it("wraps a selection in a background-colour span", () => {
    expect(applyInlineMark("hello", 0, 5, { kind: "background", value: "#fef08a" }).value).toBe(
      '<span style="background-color: #fef08a">hello</span>',
    );
  });

  it("rejects out-of-range selections", () => {
    expect(() => applyInlineMark("hello", 0, 99, { kind: "bold" })).toThrow();
    expect(() => applyInlineMark("hello", -1, 2, { kind: "bold" })).toThrow();
    expect(() => applyInlineMark("hello", 3, 2, { kind: "bold" })).toThrow();
  });

  it("rejects a link or colour without a value", () => {
    expect(() => applyInlineMark("hello", 0, 5, { kind: "link", value: "" })).toThrow();
    expect(() => applyInlineMark("hello", 0, 5, { kind: "color", value: "" })).toThrow();
  });
});

describe("blockSourceText", () => {
  it("serializes paragraph segments to markdown source", () => {
    const block: PostBlock = {
      type: "paragraph",
      id: "1",
      segments: [{ text: "plain " }, { text: "bold", bold: true }],
    };
    expect(blockSourceText(block)).toBe("plain **bold**");
  });

  it("serializes one list item per line", () => {
    const block: PostBlock = {
      type: "list",
      id: "2",
      items: [[{ text: "one" }], [{ text: "two", italic: true }]],
    };
    expect(blockSourceText(block)).toBe("one\n*two*");
  });

  it("returns code text verbatim", () => {
    expect(blockSourceText({ type: "code", id: "3", text: "const x = 1;" })).toBe("const x = 1;");
  });

  it("returns an empty source for blocks without editable text", () => {
    expect(blockSourceText({ type: "divider", id: "4" })).toBe("");
    expect(
      blockSourceText({ type: "image", id: "5", alt: "alt", url: "https://example.com/x.png" }),
    ).toBe("");
  });
});
