import { expect, test } from "vite-plus/test";

import type { PostBlock } from "#lib/server/db";
import {
  clearedReviewState,
  hasNonEmptyReviewText,
  isReviewProposalStale,
  selectedReviewBlocks,
} from "./review-scope";

const blocks: PostBlock[] = [
  { type: "paragraph", id: "p1", segments: [{ text: "First paragraph" }] },
  { type: "paragraph", id: "p2", segments: [{ text: "  \n " }] },
  { type: "list", id: "l1", items: [[], [{ text: "List content" }]] },
];

test("review scope lists only selected document blocks in document order", () => {
  expect(selectedReviewBlocks(blocks, ["l1", "p1"]).map((block) => block.id)).toEqual(["p1", "l1"]);
});

test("empty and whitespace-only selected blocks are not reviewable", () => {
  expect(hasNonEmptyReviewText(blocks, ["p2"])).toBe(false);
  expect(hasNonEmptyReviewText(blocks, ["p2", "l1"])).toBe(true);
  expect(hasNonEmptyReviewText(blocks, [])).toBe(false);
});

test("accept and reject completion clear the active proposal review state", () => {
  expect(clearedReviewState()).toEqual({
    proposal: null,
    baselineFingerprint: null,
    error: null,
    conflict: false,
  });
});

test("review proposal becomes stale when the document or version changes", () => {
  const baseline = {
    conflict: false,
    currentDocumentFingerprint: "same",
    proposalVersion: 4,
    currentVersion: 4,
    baselineFingerprint: "same",
  };
  expect(isReviewProposalStale(baseline)).toBe(false);
  expect(isReviewProposalStale({ ...baseline, currentDocumentFingerprint: "changed" })).toBe(true);
  expect(isReviewProposalStale({ ...baseline, currentVersion: 5 })).toBe(true);
  expect(isReviewProposalStale({ ...baseline, conflict: true })).toBe(true);
  expect(() => isReviewProposalStale({ ...baseline, baselineFingerprint: null })).toThrow(
    "active proposal must have a document baseline",
  );
});
