import { assert } from "assertcheck";
import { segmentText, type Segment } from "#lib/blocks";
import type { PostBlock } from "#lib/server/db";

export function selectedReviewBlocks(blocks: PostBlock[], selectedBlockIds: string[]): PostBlock[] {
  return blocks.filter((block) => selectedBlockIds.includes(block.id));
}

export function hasNonEmptyReviewText(blocks: PostBlock[], selectedBlockIds: string[]): boolean {
  return selectedReviewBlocks(blocks, selectedBlockIds).some((block) => {
    if (block.type === "divider" || block.type === "image") return false;
    if (block.type === "table") {
      const rowHasText = (row: Segment[][]) =>
        row.some((cell) => segmentText(cell).trim().length > 0);
      return rowHasText(block.header) || block.rows.some(rowHasText);
    }
    if (block.type === "list" || block.type === "ordered-list") {
      return block.items.some((item) => segmentText(item).trim().length > 0);
    }
    if (block.type === "task-list") {
      return block.items.some((item) => segmentText(item.text).trim().length > 0);
    }
    if (block.type === "code") return block.text.trim().length > 0;
    if (block.type === "paragraph" || block.type === "heading" || block.type === "quote") {
      return segmentText(block.segments).trim().length > 0;
    }
    return false;
  });
}

export function clearedReviewState(): {
  proposal: null;
  baselineFingerprint: null;
  error: null;
  conflict: false;
} {
  return {
    proposal: null,
    baselineFingerprint: null,
    error: null,
    conflict: false,
  };
}

export function isReviewProposalStale(input: {
  conflict: boolean;
  currentDocumentFingerprint: string;
  proposalVersion: number;
  currentVersion: number;
  baselineFingerprint: string | null;
}): boolean {
  assert.notNil(input.baselineFingerprint, "active proposal must have a document baseline");
  return (
    input.conflict ||
    input.currentVersion !== input.proposalVersion ||
    input.currentDocumentFingerprint !== input.baselineFingerprint
  );
}
