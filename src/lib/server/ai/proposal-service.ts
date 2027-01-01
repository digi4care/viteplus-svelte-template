import { getPostDocument, postBlockText, type PostBlock, type PostDocument } from "#lib/server/db";
import {
  isValidPassageRange,
  passageText,
  type PassageRange,
} from "#lib/components/editor/passage-scope";
import type { ProposalWriter, ProposalWriterBlock } from "./proposal-writer";
import { storeProposal } from "./proposal-store";

type ProposalChange = {
  blockId: string;
  type: PostBlock["type"];
  beforeText: string;
  afterText: string;
};

type ProposalResult = {
  proposalId: string;
  postId: number;
  basedOnVersion: number;
  instruction: string;
  selectedBlockIds: string[];
  changes: ProposalChange[];
  scope?: PassageRange[];
};

type ProposalGuidance = {
  tone: string;
  guidelines: string;
};

type GenerateProposalInput = {
  postId: number;
  version: number;
  instruction: string;
  selectedBlockIds?: string[];
  scope?: PassageRange[];
  guidance?: ProposalGuidance;
  model?: string;
  thinking?: string;
  mode?: string;
};

const NON_EDITABLE_BLOCK_TYPES = new Set<PostBlock["type"]>(["table", "divider", "image"]);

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

function normalizeScope(value: unknown): PassageRange[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ProposalServiceError(400, "Invalid scope");
  }
  const ranges: PassageRange[] = [];
  const seen = new Set<string>();
  for (const rawRange of value) {
    if (typeof rawRange !== "object" || rawRange === null || Array.isArray(rawRange)) {
      throw new ProposalServiceError(400, "Invalid scope");
    }
    const range = rawRange as { blockId?: unknown; start?: unknown; end?: unknown };
    if (typeof range.blockId !== "string" || range.blockId.length === 0) {
      throw new ProposalServiceError(400, "Invalid scope");
    }
    if (
      typeof range.start !== "number" ||
      typeof range.end !== "number" ||
      !Number.isInteger(range.start) ||
      !Number.isInteger(range.end)
    ) {
      throw new ProposalServiceError(400, "Invalid scope");
    }
    if (seen.has(range.blockId)) {
      throw new ProposalServiceError(400, "Invalid scope");
    }
    seen.add(range.blockId);
    ranges.push({ blockId: range.blockId, start: range.start, end: range.end });
  }
  return ranges;
}

function normalizeGuidance(value: unknown): ProposalGuidance | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ProposalServiceError(400, "Invalid guidance");
  }
  const guidance = value as { tone?: unknown; guidelines?: unknown };
  const tone = typeof guidance.tone === "string" ? guidance.tone.trim() : "";
  const guidelines = typeof guidance.guidelines === "string" ? guidance.guidelines.trim() : "";
  if (!tone && !guidelines) return undefined;
  return { tone, guidelines };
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
  passageTexts?: Map<string, string>;
  changes: unknown;
}): ProposalChange[] {
  const { selectedBlockIds, blocksById, passageTexts, changes } = args;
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
    if (NON_EDITABLE_BLOCK_TYPES.has(block.type)) {
      throw new ProposalServiceError(502, "Proposal writer changed a non-editable block");
    }

    seen.add(change.blockId);
    normalized.push({
      blockId: change.blockId,
      type: block.type,
      beforeText: passageTexts?.get(change.blockId) ?? postBlockText(block),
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

function editableBlock(blocksById: Map<string, PostBlock>, id: string): PostBlock {
  const block = blocksById.get(id);
  if (!block) {
    throw new ProposalServiceError(400, "Selected block not found");
  }
  if (NON_EDITABLE_BLOCK_TYPES.has(block.type)) {
    throw new ProposalServiceError(400, "Selected block type is not editable");
  }
  return block;
}

function buildSelectedBlocks(
  blocksById: Map<string, PostBlock>,
  scope: PassageRange[] | undefined,
  selectedBlockIds: string[],
): { selectedBlocks: ProposalWriterBlock[]; passageTexts: Map<string, string> } {
  const selectedBlocks: ProposalWriterBlock[] = [];
  const passageTexts = new Map<string, string>();
  if (scope) {
    for (const range of scope) {
      const block = editableBlock(blocksById, range.blockId);
      if (!isValidPassageRange(block, range)) {
        throw new ProposalServiceError(400, "Invalid passage scope");
      }
      const text = passageText(block, range);
      passageTexts.set(range.blockId, text);
      selectedBlocks.push({ id: block.id, type: block.type, text });
    }
    return { selectedBlocks, passageTexts };
  }
  for (const id of selectedBlockIds) {
    selectedBlocks.push(toWriterBlock(editableBlock(blocksById, id)));
  }
  return { selectedBlocks, passageTexts };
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
    const guidance = normalizeGuidance(input.guidance);
    const scope = input.scope !== undefined ? normalizeScope(input.scope) : undefined;
    const selectedBlockIds = scope
      ? scope.map((range) => range.blockId)
      : normalizeSelectedBlockIds(input.selectedBlockIds);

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

    const { selectedBlocks, passageTexts } = buildSelectedBlocks(
      blocksById,
      scope,
      selectedBlockIds,
    );

    let writerResult: { changes: unknown };
    try {
      writerResult = await this.#writer.generateProposal({
        postId: input.postId,
        instruction,
        selectedBlocks,
        document: {
          version: 5,
          blocks: current.document.blocks.map(toWriterBlock),
        },
        ...(guidance ? { guidance } : {}),
        ...(input.model ? { model: input.model } : {}),
        ...(input.thinking ? { thinking: input.thinking } : {}),
        ...(input.mode ? { mode: input.mode } : {}),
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
      passageTexts: scope ? passageTexts : undefined,
      changes: writerResult.changes,
    });

    const proposalId = storeProposal({
      postId: input.postId,
      basedOnVersion: current.version,
      selectedBlockIds,
      changes,
      ...(scope ? { scope } : {}),
    });
    return {
      proposalId,
      postId: input.postId,
      basedOnVersion: current.version,
      instruction,
      selectedBlockIds,
      changes,
      ...(scope ? { scope } : {}),
    };
  }
}
