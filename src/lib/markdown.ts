import { assert } from "assertcheck";
import { isSafeCssColor, isSafeLinkUrl } from "./segments";
import {
  createBlockId,
  isHeadingLevel,
  segmentText,
  type PostBlock,
  type Segment,
} from "#lib/blocks";

type InlineState = {
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  code?: boolean;
  link?: string;
  color?: string;
  background?: string;
};

function pushSegment(segments: Segment[], text: string, state: InlineState): void {
  if (text.length === 0) return;
  const segment: Segment = { text };
  if (state.bold) segment.bold = true;
  if (state.italic) segment.italic = true;
  if (state.strike) segment.strike = true;
  if (state.code) segment.code = true;
  if (state.link) segment.link = state.link;
  if (state.color) segment.color = state.color;
  if (state.background) segment.background = state.background;
  const last = segments.at(-1);
  if (
    last &&
    last.bold === segment.bold &&
    last.italic === segment.italic &&
    last.strike === segment.strike &&
    last.code === segment.code &&
    last.link === segment.link &&
    last.color === segment.color &&
    last.background === segment.background
  ) {
    last.text += text;
    return;
  }
  segments.push(segment);
}

function restoreState(state: InlineState, saved: InlineState): void {
  for (const key of Object.keys(state) as (keyof InlineState)[]) {
    delete state[key];
  }
  Object.assign(state, saved);
}

const SPAN_OPEN = /^<span\s+style="([^"]*)"\s*>/u;
const STYLE_PROP = /(?:^|;)\s*(color|background-color)\s*:\s*([^;]+)/gu;

function parseSpanStyle(style: string): { color?: string; background?: string } {
  const result: { color?: string; background?: string } = {};
  for (const match of style.matchAll(STYLE_PROP)) {
    const value = match[2]?.trim();
    if (!value || !isSafeCssColor(value)) continue;
    if (match[1] === "color") result.color = value;
    if (match[1] === "background-color") result.background = value;
  }
  return result;
}

function tryParseSpan(
  rest: string,
  segments: Segment[],
  state: InlineState,
  flush: () => void,
): number {
  const spanMatch = SPAN_OPEN.exec(rest);
  if (!spanMatch) return -1;
  const closeIndex = rest.indexOf("</span>", spanMatch[0].length);
  if (closeIndex === -1) return -1;
  flush();
  const inner = rest.slice(spanMatch[0].length, closeIndex);
  const saved = { ...state };
  Object.assign(state, parseSpanStyle(spanMatch[1] ?? ""));
  pushSegment(segments, inner, state);
  restoreState(state, saved);
  return closeIndex + "</span>".length;
}

function tryParseLink(
  rest: string,
  segments: Segment[],
  state: InlineState,
  flush: () => void,
): number {
  const linkMatch = /^\[([^\]]*)\]\(([^)\s]+)\)/u.exec(rest);
  if (!linkMatch) return -1;
  flush();
  if (isSafeLinkUrl(linkMatch[2])) {
    const saved = { ...state };
    state.link = linkMatch[2];
    pushSegment(segments, linkMatch[1] ?? "", state);
    restoreState(state, saved);
  } else {
    pushSegment(segments, linkMatch[1] ?? "", state);
  }
  return linkMatch[0].length;
}

/** Parses one line of inline markdown into segments. */
export function parseInline(text: string): Segment[] {
  assert.string(text, "Inline markdown must be a string");
  const segments: Segment[] = [];
  const state: InlineState = {};
  let buffer = "";
  const flush = () => {
    if (buffer.length > 0) {
      pushSegment(segments, buffer, state);
      buffer = "";
    }
  };
  let index = 0;
  while (index < text.length) {
    const rest = text.slice(index);
    const spanConsumed = tryParseSpan(rest, segments, state, flush);
    if (spanConsumed !== -1) {
      index += spanConsumed;
      continue;
    }
    if (rest.startsWith("**")) {
      flush();
      state.bold = !state.bold;
      index += 2;
      continue;
    }
    if (rest.startsWith("~~")) {
      flush();
      state.strike = !state.strike;
      index += 2;
      continue;
    }
    if (rest.startsWith("`")) {
      flush();
      state.code = !state.code;
      index += 1;
      continue;
    }
    if (rest.startsWith("*") || rest.startsWith("_")) {
      flush();
      state.italic = !state.italic;
      index += 1;
      continue;
    }
    if (rest.startsWith("[")) {
      const linkConsumed = tryParseLink(rest, segments, state, flush);
      if (linkConsumed !== -1) {
        index += linkConsumed;
        continue;
      }
    }
    buffer += rest[0];
    index += 1;
  }
  flush();
  return segments;
}

function escapePlainText(text: string): string {
  return text.replace(/([\\`*_[\]~<>])/gu, "\\$1");
}

export function segmentStyleParts(segment: Segment): string[] {
  const parts: string[] = [];
  if (segment.color && isSafeCssColor(segment.color)) parts.push(`color: ${segment.color}`);
  if (segment.background && isSafeCssColor(segment.background))
    parts.push(`background-color: ${segment.background}`);
  return parts;
}

function serializeSegment(segment: Segment): string {
  let out = segment.code
    ? `\`${segment.text.replace(/`/gu, "\\`")}\``
    : escapePlainText(segment.text);
  if (segment.link && isSafeLinkUrl(segment.link)) out = `[${out}](${segment.link})`;
  if (segment.strike) out = `~~${out}~~`;
  if (segment.italic) out = `*${out}*`;
  if (segment.bold) out = `**${out}**`;
  const styleParts = segmentStyleParts(segment);
  if (styleParts.length > 0) out = `<span style="${styleParts.join("; ")}">${out}</span>`;
  return out;
}

export function serializeSegments(segments: Segment[]): string {
  return segments.map(serializeSegment).join("");
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?[\s:|-]+\|?\s*$/u.test(line) && line.includes("-");
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i += 1) {
    const char = trimmed[i];
    if (char === "\\" && trimmed[i + 1] === "|") {
      current += "|";
      i += 1;
    } else if (char === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function escapeTableCell(text: string): string {
  return text.replace(/\|/gu, "\\|");
}

export function parseMarkdown(source: string, nextId: () => string = createBlockId): PostBlock[] {
  assert.string(source, "Markdown source must be a string");
  const lines = source.split("\n");
  const blocks: PostBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (line.trim() === "") {
      i += 1;
      continue;
    }
    const headingMatch = /^(#{1,6})\s+(.*)$/u.exec(line);
    if (headingMatch && isHeadingLevel(headingMatch[1]?.length ?? 0)) {
      blocks.push({
        type: "heading",
        id: nextId(),
        level: headingMatch[1]!.length as 1 | 2 | 3 | 4 | 5 | 6,
        segments: parseInline(headingMatch[2] ?? ""),
      });
      i += 1;
      continue;
    }
    if (line.startsWith("> ")) {
      const quoted: string[] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith("> ")) {
        quoted.push((lines[i] ?? "").slice(2));
        i += 1;
      }
      blocks.push({ type: "quote", id: nextId(), segments: parseInline(quoted.join("\n")) });
      continue;
    }
    if (line.trim() === "---" || line.trim() === "***") {
      blocks.push({ type: "divider", id: nextId() });
      i += 1;
      continue;
    }
    const imageMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)$/u.exec(line.trim());
    if (imageMatch) {
      blocks.push({
        type: "image",
        id: nextId(),
        alt: imageMatch[1] ?? "",
        url: imageMatch[2] ?? "",
      });
      i += 1;
      continue;
    }
    if (line.startsWith("```")) {
      i += 1;
      const codeLines: string[] = [];
      while (i < lines.length && !(lines[i] ?? "").startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      i += 1;
      blocks.push({ type: "code", id: nextId(), text: codeLines.join("\n") });
      continue;
    }
    if (line.startsWith("|") && isTableSeparator(lines[i + 1] ?? "")) {
      const header = splitTableRow(line).map(parseInline);
      i += 2;
      const rows: Segment[][][] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith("|")) {
        rows.push(splitTableRow(lines[i] ?? "").map(parseInline));
        i += 1;
      }
      blocks.push({ type: "table", id: nextId(), header, rows });
      continue;
    }
    if (/^-\s+\[[ x]\]/u.test(line)) {
      const items: { text: Segment[]; checked: boolean }[] = [];
      while (i < lines.length && /^-\s+\[[ x]\]/u.test(lines[i] ?? "")) {
        const taskLine = lines[i] ?? "";
        items.push({
          text: parseInline(taskLine.replace(/^-\s+\[[ x]\]\s*/u, "")),
          checked: taskLine.includes("[x]") || taskLine.includes("[X]"),
        });
        i += 1;
      }
      blocks.push({ type: "task-list", id: nextId(), items });
      continue;
    }
    if (/^[-*+]\s+/u.test(line)) {
      const items: Segment[][] = [];
      while (i < lines.length && /^[-*+]\s+/u.test(lines[i] ?? "")) {
        items.push(parseInline((lines[i] ?? "").replace(/^[-*+]\s+/u, "")));
        i += 1;
      }
      blocks.push({ type: "list", id: nextId(), items });
      continue;
    }
    if (/^\d+\.\s+/u.test(line)) {
      const items: Segment[][] = [];
      while (i < lines.length && /^\d+\.\s+/u.test(lines[i] ?? "")) {
        items.push(parseInline((lines[i] ?? "").replace(/^\d+\.\s+/u, "")));
        i += 1;
      }
      blocks.push({ type: "ordered-list", id: nextId(), items });
      continue;
    }
    const paragraphLines: string[] = [];
    while (i < lines.length && (lines[i] ?? "").trim() !== "") {
      paragraphLines.push(lines[i] ?? "");
      i += 1;
    }
    blocks.push({
      type: "paragraph",
      id: nextId(),
      segments: parseInline(paragraphLines.join(" ")),
    });
  }
  if (blocks.length === 0) {
    blocks.push({ type: "paragraph", id: nextId(), segments: [] });
  }
  return blocks;
}

export function serializeMarkdown(blocks: PostBlock[]): string {
  assert.array(blocks, "Blocks must be an array");
  return blocks
    .map((block) => {
      switch (block.type) {
        case "paragraph":
          return serializeSegments(block.segments);
        case "heading":
          return `${"#".repeat(block.level)} ${serializeSegments(block.segments)}`;
        case "quote":
          return serializeSegments(block.segments)
            .split("\n")
            .map((line) => `> ${line}`)
            .join("\n");
        case "list":
          return block.items.map((item) => `- ${serializeSegments(item)}`).join("\n");
        case "ordered-list":
          return block.items
            .map((item, index) => `${index + 1}. ${serializeSegments(item)}`)
            .join("\n");
        case "task-list":
          return block.items
            .map((item) => `- [${item.checked ? "x" : " "}] ${serializeSegments(item.text)}`)
            .join("\n");
        case "code":
          return "```\n" + block.text + "\n```";
        case "table": {
          const header = `| ${block.header.map((cell) => escapeTableCell(serializeSegments(cell))).join(" | ")} |`;
          const separator = `| ${block.header.map(() => "---").join(" | ")} |`;
          const rows = block.rows.map(
            (row) =>
              `| ${row.map((cell) => escapeTableCell(serializeSegments(cell))).join(" | ")} |`,
          );
          return [header, separator, ...rows].join("\n");
        }
        case "image":
          return `![${block.alt}](${block.url})`;
        case "divider":
          return "---";
        default: {
          const exhaustive: never = block;
          throw new Error(`Unhandled block type: ${JSON.stringify(exhaustive)}`);
        }
      }
    })
    .join("\n\n");
}

export function blockPlainText(block: PostBlock): string {
  switch (block.type) {
    case "paragraph":
    case "quote":
    case "heading":
      return segmentText(block.segments);
    case "list":
    case "ordered-list":
      return block.items.map(segmentText).join("\n");
    case "task-list":
      return block.items.map((item) => segmentText(item.text)).join("\n");
    case "code":
      return block.text;
    case "table":
      return [
        ...block.header.map(segmentText),
        ...block.rows.flatMap((row) => row.map(segmentText)),
      ].join("\n");
    case "image":
      return block.alt;
    case "divider":
      return "";
    default: {
      const exhaustive: never = block;
      throw new Error(`Unhandled block type: ${JSON.stringify(exhaustive)}`);
    }
  }
}
