import { assert } from "assertcheck";
import type { PostBlock } from "#lib/blocks";
import { serializeSegments } from "#lib/markdown";
import { isSafeCssColor, isSafeLinkUrl } from "#lib/segments";

type InlineMarkKind = "bold" | "italic" | "strike" | "code";

export type InlineMarkApplication =
  | { kind: InlineMarkKind }
  | { kind: "link"; value: string }
  | { kind: "color" | "background"; value: string };

type MarkEditResult = {
  value: string;
  selectionStart: number;
  selectionEnd: number;
};

const MARKERS: Record<InlineMarkKind, string> = {
  bold: "**",
  italic: "*",
  strike: "~~",
  code: "`",
};

function isMarkerMark(mark: InlineMarkApplication): mark is { kind: InlineMarkKind } {
  return (
    mark.kind === "bold" || mark.kind === "italic" || mark.kind === "strike" || mark.kind === "code"
  );
}

export function applyInlineMark(
  source: string,
  selectionStart: number,
  selectionEnd: number,
  mark: InlineMarkApplication,
): MarkEditResult {
  assert.string(source, "Inline mark source must be a string");
  assert.integer(selectionStart, "Selection start must be an integer");
  assert.integer(selectionEnd, "Selection end must be an integer");
  assert.greaterOrEqual(selectionStart, 0, "Selection start must not be negative");
  assert.lessOrEqual(selectionStart, selectionEnd, "Selection start must not exceed selection end");
  assert.lessOrEqual(
    selectionEnd,
    source.length,
    "Selection end must not exceed the source length",
  );
  assert.notNil(mark, "Inline mark must be provided");
  assert.string(mark.kind, "Inline mark kind must be a string");
  if (!isMarkerMark(mark)) {
    assert.string(mark.value, "Valued inline marks must carry a string value");
    assert.notEmpty(mark.value.trim(), "Valued inline marks must carry a non-empty value");
  }

  const before = source.slice(0, selectionStart);
  const selected = source.slice(selectionStart, selectionEnd);
  const after = source.slice(selectionEnd);

  if (isMarkerMark(mark)) {
    const marker = MARKERS[mark.kind];
    const innerOnly = before.endsWith(marker) && after.startsWith(marker) && selected.length > 0;
    if (innerOnly) {
      const value = `${before.slice(0, before.length - marker.length)}${selected}${after.slice(marker.length)}`;
      return {
        value,
        selectionStart: before.length - marker.length,
        selectionEnd: before.length - marker.length + selected.length,
      };
    }
    const wrapped =
      selected.startsWith(marker) &&
      selected.endsWith(marker) &&
      selected.length >= marker.length * 2;
    if (wrapped) {
      const inner = selected.slice(marker.length, selected.length - marker.length);
      return {
        value: `${before}${inner}${after}`,
        selectionStart: before.length,
        selectionEnd: before.length + inner.length,
      };
    }
    const value = `${before}${marker}${selected}${marker}${after}`;
    return {
      value,
      selectionStart: before.length + marker.length,
      selectionEnd: before.length + marker.length + selected.length,
    };
  }

  if (mark.kind === "link") {
    if (!isSafeLinkUrl(mark.value)) return { value: source, selectionStart, selectionEnd };
    const value = `${before}[${selected}](${mark.value})${after}`;
    return {
      value,
      selectionStart: before.length + 1,
      selectionEnd: before.length + 1 + selected.length,
    };
  }

  if (!isSafeCssColor(mark.value)) return { value: source, selectionStart, selectionEnd };
  const property = mark.kind === "color" ? "color" : "background-color";
  const value = `${before}<span style="${property}: ${mark.value}">${selected}</span>${after}`;
  return {
    value,
    selectionStart: before.length + `<span style="${property}: ${mark.value}">`.length,
    selectionEnd:
      before.length + `<span style="${property}: ${mark.value}">`.length + selected.length,
  };
}

export function blockSourceText(block: PostBlock): string {
  assert.notNil(block, "Block must be provided");
  assert.string(block.type, "Block type must be a string");
  switch (block.type) {
    case "paragraph":
    case "quote":
    case "heading":
      return serializeSegments(block.segments);
    case "list":
    case "ordered-list":
      return block.items.map((item) => serializeSegments(item)).join("\n");
    case "task-list":
      return block.items.map((item) => serializeSegments(item.text)).join("\n");
    case "code":
      return block.text;
    case "table":
    case "image":
    case "divider":
      return "";
    default: {
      const exhaustive: never = block;
      throw new Error(`Unhandled block type: ${JSON.stringify(exhaustive)}`);
    }
  }
}
