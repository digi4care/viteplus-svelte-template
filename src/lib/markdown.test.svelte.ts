import { describe, expect, it } from "vitest";
import { parseMarkdown, serializeMarkdown } from "./markdown";

describe("markdown round-trip oracle", () => {
  it("round-trips every block type and inline marks losslessly", () => {
    const source = [
      "# Title",
      "",
      'A **bold** and *italic* and ~~struck~~ and `code` and [link](https://example.com) and <span style="color: #b91c1c">red</span> passage.',
      "",
      "> A quote",
      "",
      "- one",
      "- two",
      "",
      "1. first",
      "2. second",
      "",
      "- [x] done",
      "- [ ] todo",
      "",
      "```",
      "const x = 1;",
      "```",
      "",
      "| Name | Value |",
      "| --- | --- |",
      "| a | 1 |",
      "",
      "![Alt text](https://example.com/img.png)",
      "",
      "---",
    ].join("\n");

    const blocks = parseMarkdown(source);
    expect(blocks.map((block) => block.type)).toEqual([
      "heading",
      "paragraph",
      "quote",
      "list",
      "ordered-list",
      "task-list",
      "code",
      "table",
      "image",
      "divider",
    ]);
    expect(serializeMarkdown(blocks)).toBe(source);
  });

  it("parses heading levels H1-H6", () => {
    const blocks = parseMarkdown("# H1\n\n## H2\n\n### H3\n\n#### H4\n\n##### H5\n\n###### H6");
    expect(blocks.map((block) => (block.type === "heading" ? block.level : null))).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });

  it("preserves segment marks on headings, quotes and list items", () => {
    const blocks = parseMarkdown("## **Bold** heading\n\n> *italic* quote\n\n- **bold** item");
    expect(blocks[0]).toMatchObject({
      type: "heading",
      segments: [{ text: "Bold", bold: true }, { text: " heading" }],
    });
    expect(blocks[1]).toMatchObject({
      type: "quote",
      segments: [{ text: "italic", italic: true }, { text: " quote" }],
    });
    expect(blocks[2]).toMatchObject({
      type: "list",
      items: [[{ text: "bold", bold: true }, { text: " item" }]],
    });
  });

  it("escapes pipe characters in table cells", () => {
    const blocks = parseMarkdown("| A |\n| --- |\n| a \\| b |");
    expect(blocks[0]).toMatchObject({
      type: "table",
      header: [[{ text: "A" }]],
      rows: [[[{ text: "a | b" }]]],
    });
    expect(serializeMarkdown(blocks)).toBe("| A |\n| --- |\n| a \\| b |");
  });

  it("treats a bare paragraph and trailing empty paragraph as paragraphs", () => {
    expect(parseMarkdown("hello").map((block) => block.type)).toEqual(["paragraph"]);
    expect(parseMarkdown("").map((block) => block.type)).toEqual(["paragraph"]);
  });
});
