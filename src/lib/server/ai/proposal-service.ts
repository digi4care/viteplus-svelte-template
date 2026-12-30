import { getPostDocument, postBlockText, type PostBlock, type PostDocument } from "#lib/server/db";
import type { ProposalWriter, ProposalWriterBlock } from "./proposal-writer";

export type ProposalChange = {
  blockId: string;
  type: PostBlock["type"];
  beforeText: string;
  afterText: string;
};

export type ProposalResult = {
  postId: number;
  basedOnVersion: number;
  instruction: string;
  selectedBlockIds: string[];
  changes: ProposalChange[];
};

export type GenerateProposalInput = {
  postId: number;
  version: number;
  instruction: string;
  selectedBlockIds: string[];
};

export class ProposalServiceError extends Error {
  readonly status: number;

  constructor(status: number, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.status = status;
  }
}

type ProposalServiceDeps = {
  writer: ProposalWriter;
  getDocument?: (postId: number) => { version: number; document: PostDocument } | null;
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function normalizeInstruction(value: unknown): string {
  if (typeof value !== "string") {
    throw new ProposalServiceError(400, "Invalid instruction");
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ProposalServiceError(400, "Instruction is required");
  }
  if (trimmed.length > 4000) {
    throw new ProposalServiceError(400, "Instruction is too long");
  }
  return trimmed;
}

function normalizeSelectedBlockIds(value: unknown): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ProposalServiceError(400, "Invalid selectedBlockIds");
  }
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const id of value) {
    if (typeof id !== "string" || id.length === 0) {
      throw new ProposalServiceError(400, "Invalid selectedBlockIds");
    }
    if (seen.has(id)) {
      throw new ProposalServiceError(400, "Invalid selectedBlockIds");
    }
    seen.add(id);
    ids.push(id);
  }
  return ids;
}

function normalizeVersion(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    !Number.isSafeInteger(value) ||
    value < 1
  ) {
    throw new ProposalServiceError(400, "Invalid version");
  }
  return value;
}

function toWriterBlock(block: PostBlock): ProposalWriterBlock {
  return { id: block.id, type: block.type, text: postBlockText(block) };
}

function validateWriterChanges(args: {
  selectedBlockIds: string[];
  blocksById: Map<string, PostBlock>;
  changes: unknown;
}): ProposalChange[] {
  const { selectedBlockIds, blocksById, changes } = args;
  if (!Array.isArray(changes) || changes.length !== selectedBlockIds.length) {
    throw new ProposalServiceError(502, "Proposal writer returned invalid changes");
  }

  const seen = new Set<string>();
  const selectedSet = new Set(selectedBlockIds);
  const normalized: ProposalChange[] = [];

  for (const rawChange of changes) {
    if (typeof rawChange !== "object" || rawChange === null || Array.isArray(rawChange)) {
      throw new ProposalServiceError(502, "Proposal writer returned invalid changes");
    }
    const change = rawChange as { blockId?: unknown; text?: unknown };
    if (typeof change.blockId !== "string" || change.blockId.length === 0) {
      throw new ProposalServiceError(502, "Proposal writer returned invalid changes");
    }
    if (typeof change.text !== "string") {
      throw new ProposalServiceError(502, "Proposal writer returned invalid changes");
    }
    if (seen.has(change.blockId)) {
      throw new ProposalServiceError(502, "Proposal writer returned duplicate changes");
    }
    if (!selectedSet.has(change.blockId)) {
      throw new ProposalServiceError(502, "Proposal writer changed a non-selected block");
    }
    const block = blocksById.get(change.blockId);
    if (!block) {
      throw new ProposalServiceError(400, "Selected block not found");
    }

    seen.add(change.blockId);
    normalized.push({
      blockId: change.blockId,
      type: block.type,
      beforeText: postBlockText(block),
      afterText: change.text,
    });
  }

  // Return changes in selected-block order so UI diffs are stable.
  return selectedBlockIds.map((id) => {
    const change = normalized.find((entry) => entry.blockId === id);
    if (!change) {
      throw new ProposalServiceError(502, "Proposal writer omitted a selected block");
    }
    return change;
  });
}

export class ProposalService {
  readonly #writer: ProposalWriter;
  readonly #getDocument: (postId: number) => { version: number; document: PostDocument } | null;

  constructor(deps: ProposalServiceDeps) {
    this.#writer = deps.writer;
    this.#getDocument = deps.getDocument ?? getPostDocument;
  }

  async generateProposal(input: GenerateProposalInput): Promise<ProposalResult> {
    const version = normalizeVersion(input.version);
    const instruction = normalizeInstruction(input.instruction);
    const selectedBlockIds = normalizeSelectedBlockIds(input.selectedBlockIds);

    const current = this.#getDocument(input.postId);
    if (!current) {
      throw new ProposalServiceError(404, "Document not found");
    }
    if (current.version !== version) {
      throw new ProposalServiceError(409, "Document version conflict");
    }

    const blocksById = new Map<string, PostBlock>();
    for (const block of current.document.blocks) {
      blocksById.set(block.id, block);
    }

    const selectedBlocks: ProposalWriterBlock[] = [];
    for (const id of selectedBlockIds) {
      const block = blocksById.get(id);
      if (!block) {
        throw new ProposalServiceError(400, "Selected block not found");
      }
      selectedBlocks.push(toWriterBlock(block));
    }

    let writerResult: { changes: unknown };
    try {
      writerResult = await this.#writer.generateProposal({
        postId: input.postId,
        instruction,
        selectedBlocks,
        document: {
          version: 4,
          blocks: current.document.blocks.map(toWriterBlock),
        },
      });
    } catch (error) {
      if (error instanceof ProposalServiceError) throw error;
      // Never surface raw writer/ACP diagnostics (which may embed stderr)
      // to callers; keep the original error as cause for server-side debugging.
      throw new ProposalServiceError(502, "Proposal generation failed", { cause: error });
    }

    const changes = validateWriterChanges({
      selectedBlockIds,
      blocksById,
      changes: writerResult.changes,
    });

    return {
      postId: input.postId,
      basedOnVersion: current.version,
      instruction,
      selectedBlockIds,
      changes,
    };
  }
}

export function isNonEmptyInstruction(value: unknown): value is string {
  return isNonEmptyString(value);
}
