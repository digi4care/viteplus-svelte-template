import { assert } from "assertcheck";
import { segmentText, type PostBlock, type Segment } from "#lib/blocks";
import { blockPlainText, parseInline } from "#lib/markdown";

export type PassageRange = {
  blockId: string;
  start: number;
  end: number;
};

const PASSAGE_BLOCK_TYPES = [
  "paragraph",
  "heading",
  "quote",
  "code",
  "list",
  "ordered-list",
  "task-list",
] as const;
export type PassageBlockType = (typeof PASSAGE_BLOCK_TYPES)[number];

export function isPassageBlockType(type: PostBlock["type"]): type is PassageBlockType {
  return (PASSAGE_BLOCK_TYPES as readonly string[]).includes(type);
}

export function normalizePassageText(text: string): string {
  assert.string(text, "Passage text must be a string");
  return text.trim().replace(/\s+/gu, " ");
}

export function isValidPassageRange(block: PostBlock, range: PassageRange): boolean {
  assert.notNil(block, "Block must be provided");
  assert.notNil(range, "Passage range must be provided");
  if (range.blockId !== block.id) return false;
  if (!isPassageBlockType(block.type)) return false;
  if (!Number.isInteger(range.start) || !Number.isInteger(range.end)) return false;
  if (range.start < 0 || range.end > blockPlainText(block).length) return false;
  if (range.start >= range.end) return false;
  return normalizePassageText(passageText(block, range)).length >= 3;
}

export function passageText(block: PostBlock, range: PassageRange): string {
  assert.notNil(block, "Block must be provided");
  assert.notNil(range, "Passage range must be provided");
  assert.string(range.blockId, "Passage range blockId must be a string");
  assert.integer(range.start, "Passage range start must be an integer");
  assert.integer(range.end, "Passage range end must be an integer");
  assert.equal(range.blockId, block.id, "Passage range must target the given block");
  const text = blockPlainText(block);
  assert.greaterOrEqual(range.start, 0, "Passage range start must not be negative");
  assert.lessOrEqual(range.end, text.length, "Passage range end must not exceed the block text");
  assert.less(range.start, range.end, "Passage range start must precede its end");
  return text.slice(range.start, range.end);
}

export function scopeFingerprint(
  blocks: PostBlock[],
  ranges: PassageRange[],
  version: number,
): string {
  assert.array(blocks, "Blocks must be an array");
  assert.array(ranges, "Passage ranges must be an array");
  assert.integer(version, "Document version must be an integer");
  const parts = ranges.map((range) => {
    const block = blocks.find((candidate) => candidate.id === range.blockId);
    assert.notNil(block, "Scope range must target an existing block");
    return `${range.blockId}:${range.start}:${range.end}:${passageText(block, range)}`;
  });
  return [String(version), ...parts].join("|");
}

export function isScopeStale(
  fingerprint: string,
  blocks: PostBlock[],
  ranges: PassageRange[],
  version: number,
): boolean {
  assert.string(fingerprint, "Scope fingerprint must be a string");
  return scopeFingerprint(blocks, ranges, version) !== fingerprint;
}

function splitSegmentsAt(segments: Segment[], offset: number): [Segment[], Segment[]] {
  assert.array(segments, "Segments must be an array");
  assert.integer(offset, "Split offset must be an integer");
  assert.greaterOrEqual(offset, 0, "Split offset must not be negative");
  assert.lessOrEqual(
    offset,
    segments.reduce((total, segment) => total + segment.text.length, 0),
    "Split offset must not exceed the segment text",
  );
  const before: Segment[] = [];
  const after: Segment[] = [];
  let position = 0;
  for (const segment of segments) {
    if (position + segment.text.length <= offset) {
      before.push(segment);
    } else if (position >= offset) {
      after.push(segment);
    } else {
      const cut = offset - position;
      before.push({ ...segment, text: segment.text.slice(0, cut) });
      after.push({ ...segment, text: segment.text.slice(cut) });
    }
    position += segment.text.length;
  }
  return [before, after];
}

export function applyPassageReplacement(
  block: PostBlock,
  range: PassageRange,
  replacementMarkdown: string,
): PostBlock {
  assert.notNil(block, "Block must be provided");
  assert.notNil(range, "Passage range must be provided");
  assert.string(replacementMarkdown, "Replacement must be a string");
  assert.equal(
    isPassageBlockType(block.type),
    true,
    "Passage replacement requires a passage block type",
  );
  assert.equal(
    isValidPassageRange(block, range),
    true,
    "Passage replacement requires a valid range",
  );
  if (block.type === "code") {
    const text =
      block.text.slice(0, range.start) + replacementMarkdown + block.text.slice(range.end);
    return { ...block, text };
  }
  if (block.type === "list" || block.type === "ordered-list") {
    return { ...block, items: applyRangeToItems(block.items, range, replacementMarkdown) };
  }
  if (block.type === "task-list") {
    return {
      ...block,
      items: applyRangeToTaskItems(block.items, range, replacementMarkdown),
    };
  }
  if (!(block.type === "paragraph" || block.type === "heading" || block.type === "quote")) {
    throw new Error("Passage replacement requires a segment-based block");
  }
  const [prefix, rest] = splitSegmentsAt(block.segments, range.start);
  const [, suffix] = splitSegmentsAt(rest, range.end - range.start);
  return { ...block, segments: [...prefix, ...parseInline(replacementMarkdown), ...suffix] };
}

function itemStarts(items: Segment[][]): number[] {
  const starts: number[] = [];
  let position = 0;
  for (const item of items) {
    starts.push(position);
    position += segmentText(item).length + 1;
  }
  return starts;
}

function locateItem(starts: number[], offset: number): number {
  let located = 0;
  for (let index = 0; index < starts.length; index += 1) {
    const start = starts[index];
    assert.notNil(start, "Item start offset must exist");
    if (start <= offset) located = index;
    else break;
  }
  return located;
}

function applyRangeToItems(
  items: Segment[][],
  range: PassageRange,
  replacementMarkdown: string,
): Segment[][] {
  const starts = itemStarts(items);
  const startItem = locateItem(starts, range.start);
  const endItem = locateItem(starts, range.end);
  const startOffset = range.start - (starts[startItem] ?? 0);
  const endOffset = range.end - (starts[endItem] ?? 0);
  const [prefix] = splitSegmentsAt(items[startItem] ?? [], startOffset);
  const [, suffix] = splitSegmentsAt(items[endItem] ?? [], endOffset);
  const replacement = replacementMarkdown.split("\n").map((line) => parseInline(line));
  const result: Segment[][] = items.slice(0, startItem);
  if (startItem === endItem) {
    if (replacement.length === 1) {
      result.push([...prefix, ...(replacement[0] ?? []), ...suffix]);
    } else {
      result.push([...prefix, ...(replacement[0] ?? [])]);
      result.push(...replacement.slice(1, -1));
      result.push([...(replacement.at(-1) ?? []), ...suffix]);
    }
  } else {
    result.push(prefix);
    replacement.forEach((line, index) => {
      result.push(index === replacement.length - 1 ? [...line, ...suffix] : line);
    });
  }
  result.push(...items.slice(endItem + 1));
  return result.length > 0 ? result : [[]];
}

function applyRangeToTaskItems(
  items: { text: Segment[]; checked: boolean }[],
  range: PassageRange,
  replacementMarkdown: string,
): { text: Segment[]; checked: boolean }[] {
  const segmentItems = items.map((item) => item.text);
  const replaced = applyRangeToItems(segmentItems, range, replacementMarkdown);
  const starts = itemStarts(segmentItems);
  const startItem = locateItem(starts, range.start);
  const endItem = locateItem(starts, range.end);
  const replacementLineCount = replacementMarkdown.split("\n").length;
  const checkedFor = (outputIndex: number): boolean => {
    if (outputIndex < startItem) return items[outputIndex]?.checked ?? false;
    if (startItem === endItem) return items[startItem]?.checked ?? false;
    if (outputIndex === startItem) return items[startItem]?.checked ?? false;
    const lastReplacementIndex = startItem + replacementLineCount - 1;
    if (outputIndex < lastReplacementIndex) return false;
    if (outputIndex === lastReplacementIndex) return items[endItem]?.checked ?? false;
    return items[endItem + (outputIndex - lastReplacementIndex)]?.checked ?? false;
  };
  return replaced.map((segments, index) => ({ text: segments, checked: checkedFor(index) }));
}

function segmentWrappers(segment: Segment): { open: string; close: string; inner: string } {
  const inner = segment.code
    ? segment.text.replace(/`/gu, "\\`")
    : segment.text.replace(/([\\`*_[\]~<>])/gu, "\\$1");
  let open = "";
  let close = "";
  if (segment.code) {
    open += "`";
    close = "`" + close;
  }
  if (segment.link) {
    open += `[`;
    close = `](${segment.link})` + close;
  }
  if (segment.strike) {
    open += "~~";
    close = "~~" + close;
  }
  if (segment.italic) {
    open += "*";
    close = "*" + close;
  }
  if (segment.bold) {
    open += "**";
    close = "**" + close;
  }
  if (segment.color || segment.background) {
    const parts: string[] = [];
    if (segment.color) parts.push(`color: ${segment.color}`);
    if (segment.background) parts.push(`background-color: ${segment.background}`);
    open += `<span style="${parts.join("; ")}">`;
    close = "</span>" + close;
  }
  return { open, close, inner };
}

export function markdownSelectionToPlain(
  segments: Segment[],
  sourceStart: number,
  sourceEnd: number,
): { start: number; end: number } | null {
  assert.array(segments, "Segments must be an array");
  assert.integer(sourceStart, "Source selection start must be an integer");
  assert.integer(sourceEnd, "Source selection end must be an integer");
  assert.greaterOrEqual(sourceStart, 0, "Source selection start must not be negative");
  assert.lessOrEqual(sourceStart, sourceEnd, "Source selection start must precede its end");
  const mapOffset = (offset: number): number | null => {
    let sourcePosition = 0;
    let plainPosition = 0;
    for (const segment of segments) {
      const { open, close, inner } = segmentWrappers(segment);
      if (inner.length !== segment.text.length) return null;
      const textStart = sourcePosition + open.length;
      const textEnd = textStart + segment.text.length;
      if (offset >= textStart && offset <= textEnd) {
        return plainPosition + (offset - textStart);
      }
      if (offset === sourcePosition) return plainPosition;
      if (offset < textEnd + close.length) return null;
      // Offset lies beyond this segment: continue with the next one.
      sourcePosition = textEnd + close.length;
      plainPosition += segment.text.length;
    }
    return offset === sourcePosition ? plainPosition : null;
  };
  const start = mapOffset(sourceStart);
  const end = mapOffset(sourceEnd);
  return start === null || end === null ? null : { start, end };
}

export function passageSegmentText(block: PostBlock): string {
  assert.notNil(block, "Block must be provided");
  if (block.type === "code") return block.text;
  if (block.type === "paragraph" || block.type === "heading" || block.type === "quote") {
    return segmentText(block.segments);
  }
  return blockPlainText(block);
}
