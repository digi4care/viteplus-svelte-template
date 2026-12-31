import { assert } from "assertcheck";

export type Segment = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  code?: boolean;
  link?: string;
  color?: string;
  background?: string;
};

export type ParagraphBlock = { type: "paragraph"; id: string; segments: Segment[] };
export type QuoteBlock = { type: "quote"; id: string; segments: Segment[] };
export type HeadingBlock = {
  type: "heading";
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  segments: Segment[];
};
export type ListBlock = { type: "list" | "ordered-list"; id: string; items: Segment[][] };
export type TaskBlock = {
  type: "task-list";
  id: string;
  items: { text: Segment[]; checked: boolean }[];
};
export type CodeBlock = { type: "code"; id: string; text: string };
export type TableBlock = {
  type: "table";
  id: string;
  header: Segment[][];
  rows: Segment[][][];
};
export type ImageBlock = { type: "image"; id: string; alt: string; url: string };
export type DividerBlock = { type: "divider"; id: string };

export type PostBlock =
  | ParagraphBlock
  | QuoteBlock
  | HeadingBlock
  | ListBlock
  | TaskBlock
  | CodeBlock
  | TableBlock
  | ImageBlock
  | DividerBlock;

export type PostDocument = { version: 5; blocks: PostBlock[] };

export function segmentText(segments: Segment[]): string {
  return segments.map((segment) => segment.text).join("");
}

export function textToSegments(text: string): Segment[] {
  return text.length === 0 ? [] : [{ text }];
}

export function createBlockId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `block-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function isHeadingLevel(value: number): value is 1 | 2 | 3 | 4 | 5 | 6 {
  return Number.isInteger(value) && value >= 1 && value <= 6;
}

export function assertHeadingLevel(level: number): asserts level is 1 | 2 | 3 | 4 | 5 | 6 {
  assert.integer(level, "Heading level must be an integer");
  assert.greaterOrEqual(level, 1, "Heading level must be at least 1");
  assert.lessOrEqual(level, 6, "Heading level must be at most 6");
}
