import { error, json } from "@sveltejs/kit";
import {
  getPostDocument,
  postBlockText,
  savePostDocument,
  type PostBlock,
  type PostDocument,
} from "#lib/server/db";
import { parseInline } from "#lib/markdown";
import {
  applyPassageReplacement,
  isValidPassageRange,
  passageText,
  type PassageRange,
} from "#lib/components/editor/passage-scope";
import type { RequestHandler } from "./$types";

type ProposalChange = {
  blockId: string;
  type: PostBlock["type"];
  beforeText: string;
  afterText: string;
};

function isBlockType(value: unknown): value is PostBlock["type"] {
  return (
    value === "paragraph" ||
    value === "heading" ||
    value === "quote" ||
    value === "list" ||
    value === "ordered-list" ||
    value === "task-list" ||
    value === "code" ||
    value === "table" ||
    value === "image" ||
    value === "divider"
  );
}

type AcceptProposalPayload = {
  proposal: {
    postId: number;
    basedOnVersion: number;
    selectedBlockIds: string[];
    changes: ProposalChange[];
    scope?: PassageRange[];
  };
};

function parsePayload(value: unknown, routePostId: number): AcceptProposalPayload {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    error(400, "Invalid request body");
  }

  const body = value as { proposal?: unknown };
  const proposal = body.proposal;
  if (typeof proposal !== "object" || proposal === null || Array.isArray(proposal)) {
    error(400, "Invalid proposal");
  }

  const proposalRecord = proposal as {
    postId?: unknown;
    basedOnVersion?: unknown;
    selectedBlockIds?: unknown;
    changes?: unknown;
    scope?: unknown;
  };

  if (
    typeof proposalRecord.postId !== "number" ||
    !Number.isInteger(proposalRecord.postId) ||
    !Number.isSafeInteger(proposalRecord.postId) ||
    proposalRecord.postId !== routePostId
  ) {
    error(400, "Invalid proposal postId");
  }

  if (
    typeof proposalRecord.basedOnVersion !== "number" ||
    !Number.isInteger(proposalRecord.basedOnVersion) ||
    !Number.isSafeInteger(proposalRecord.basedOnVersion) ||
    proposalRecord.basedOnVersion < 1
  ) {
    error(400, "Invalid proposal version");
  }

  if (
    !Array.isArray(proposalRecord.selectedBlockIds) ||
    proposalRecord.selectedBlockIds.length === 0
  ) {
    error(400, "Invalid selectedBlockIds");
  }
  const selectedBlockIds: string[] = [];
  const seenSelected = new Set<string>();
  for (const id of proposalRecord.selectedBlockIds) {
    if (typeof id !== "string" || id.length === 0) {
      error(400, "Invalid selectedBlockIds");
    }
    if (seenSelected.has(id)) {
      error(400, "Invalid selectedBlockIds");
    }
    seenSelected.add(id);
    selectedBlockIds.push(id);
  }

  if (!Array.isArray(proposalRecord.changes) || proposalRecord.changes.length === 0) {
    error(400, "Invalid proposal changes");
  }
  const changes: ProposalChange[] = [];
  const seenChangeIds = new Set<string>();
  for (const rawChange of proposalRecord.changes) {
    if (typeof rawChange !== "object" || rawChange === null || Array.isArray(rawChange)) {
      error(400, "Invalid proposal change");
    }
    const changeRecord = rawChange as {
      blockId?: unknown;
      type?: unknown;
      beforeText?: unknown;
      afterText?: unknown;
    };
    const blockId = changeRecord.blockId;
    const type = changeRecord.type;
    const beforeText = changeRecord.beforeText;
    const afterText = changeRecord.afterText;
    if (typeof blockId !== "string" || blockId.length === 0) {
      error(400, "Invalid proposal change");
    }
    if (!isBlockType(type)) {
      error(400, "Invalid proposal change");
    }
    if (typeof beforeText !== "string" || typeof afterText !== "string") {
      error(400, "Invalid proposal change");
    }
    if (seenChangeIds.has(blockId)) {
      error(400, "Invalid proposal changes");
    }
    seenChangeIds.add(blockId);
    changes.push({ blockId, type, beforeText, afterText });
  }

  if (selectedBlockIds.length !== changes.length) {
    error(400, "Proposal selection mismatch");
  }
  for (const id of selectedBlockIds) {
    if (!seenChangeIds.has(id)) {
      error(400, "Proposal selection mismatch");
    }
  }

  let scope: PassageRange[] | undefined;
  if (proposalRecord.scope !== undefined) {
    if (!Array.isArray(proposalRecord.scope) || proposalRecord.scope.length === 0) {
      error(400, "Invalid proposal scope");
    }
    const seenScopeIds = new Set<string>();
    scope = [];
    for (const rawRange of proposalRecord.scope) {
      if (typeof rawRange !== "object" || rawRange === null || Array.isArray(rawRange)) {
        error(400, "Invalid proposal scope");
      }
      const rangeRecord = rawRange as { blockId?: unknown; start?: unknown; end?: unknown };
      if (
        typeof rangeRecord.blockId !== "string" ||
        rangeRecord.blockId.length === 0 ||
        typeof rangeRecord.start !== "number" ||
        typeof rangeRecord.end !== "number" ||
        !Number.isInteger(rangeRecord.start) ||
        !Number.isInteger(rangeRecord.end)
      ) {
        error(400, "Invalid proposal scope");
      }
      if (seenScopeIds.has(rangeRecord.blockId)) {
        error(400, "Invalid proposal scope");
      }
      seenScopeIds.add(rangeRecord.blockId);
      scope.push({ blockId: rangeRecord.blockId, start: rangeRecord.start, end: rangeRecord.end });
    }
    if (scope.length !== selectedBlockIds.length) {
      error(400, "Proposal selection mismatch");
    }
    for (const id of selectedBlockIds) {
      if (!seenScopeIds.has(id)) {
        error(400, "Proposal selection mismatch");
      }
    }
  }

  return {
    proposal: {
      postId: proposalRecord.postId,
      basedOnVersion: proposalRecord.basedOnVersion,
      selectedBlockIds,
      changes,
      ...(scope ? { scope } : {}),
    },
  };
}

export const POST: RequestHandler = async ({ params, request }) => {
  const postId = Number(params.postId);
  if (!Number.isSafeInteger(postId) || postId < 1) {
    error(400, "Invalid post id");
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    error(400, "Invalid JSON body");
  }

  const { proposal } = parsePayload(payload, postId);

  const current = getPostDocument(postId);
  if (!current) {
    error(404, "Document not found");
  }

  if (current.version !== proposal.basedOnVersion) {
    error(409, "Document version conflict");
  }

  const changesById = new Map<string, ProposalChange>();
  for (const change of proposal.changes) {
    changesById.set(change.blockId, change);
  }

  const scopeById = new Map<string, PassageRange>();
  for (const range of proposal.scope ?? []) {
    scopeById.set(range.blockId, range);
  }

  for (const selectedId of proposal.selectedBlockIds) {
    const block = current.document.blocks.find((candidate) => candidate.id === selectedId);
    if (!block) {
      error(400, "Proposal target block not found");
    }
    const change = changesById.get(selectedId);
    if (!change) {
      error(400, "Proposal selection mismatch");
    }
    if (change.type !== block.type) {
      error(409, "Proposal target mismatch");
    }
    const range = scopeById.get(selectedId);
    if (range) {
      if (!isValidPassageRange(block, range) || change.beforeText !== passageText(block, range)) {
        error(409, "Proposal target mismatch");
      }
    } else if (change.beforeText !== postBlockText(block)) {
      error(409, "Proposal target mismatch");
    }
  }

  const nextBlocks: PostBlock[] = current.document.blocks.map((block) => {
    const change = changesById.get(block.id);
    if (!change) {
      return block;
    }
    const range = scopeById.get(block.id);
    if (range) {
      return applyPassageReplacement(block, range, change.afterText);
    }
    // Only selected/validated targets reach this point; parse proposed
    // markdown so formatting in the proposal becomes real segments.
    if (block.type === "list" || block.type === "ordered-list") {
      return { ...block, items: change.afterText.split("\n").map((line) => parseInline(line)) };
    }
    if (block.type === "task-list") {
      return {
        ...block,
        items: change.afterText.split("\n").map((text, index) => ({
          text: parseInline(text),
          checked: block.items[index]?.checked ?? false,
        })),
      };
    }
    if (block.type === "divider" || block.type === "table" || block.type === "image") return block;
    if (block.type === "code") return { ...block, text: change.afterText };
    return { ...block, segments: parseInline(change.afterText) };
  });

  const nextDocument: PostDocument = {
    version: 5,
    blocks: nextBlocks,
  };

  const saved = savePostDocument(postId, proposal.basedOnVersion, nextDocument);
  if (!saved) {
    error(409, "Document version conflict");
  }

  return json({
    version: saved.version,
    document: saved.document,
    appliedBlockIds: proposal.selectedBlockIds,
  });
};
