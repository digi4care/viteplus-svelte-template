import { assert } from "assertcheck";
import type { PostBlock } from "#lib/server/db";

export function selectedReviewBlocks(blocks: PostBlock[], selectedBlockIds: string[]): PostBlock[] {
  return blocks.filter((block) => selectedBlockIds.includes(block.id));
}

export function hasNonEmptyReviewText(blocks: PostBlock[], selectedBlockIds: string[]): boolean {
  return selectedReviewBlocks(blocks, selectedBlockIds).some((block) => {
    if (block.type === "divider") return false;
    if (block.type === "list" || block.type === "ordered-list") {
      return block.items.some((item) => item.trim().length > 0);
    }
    if (block.type === "task-list") {
      return block.items.some((item) => item.text.trim().length > 0);
    }
    return block.text.trim().length > 0;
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
