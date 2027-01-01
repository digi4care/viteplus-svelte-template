import { randomUUID } from "node:crypto";
import { assert } from "assertcheck";
import type { PassageRange } from "#lib/components/editor/passage-scope";
import type { PostBlock } from "#lib/server/db";

type StoredProposalChange = {
  blockId: string;
  type: PostBlock["type"];
  beforeText: string;
  afterText: string;
};

export type StoredProposal = {
  postId: number;
  basedOnVersion: number;
  selectedBlockIds: string[];
  changes: StoredProposalChange[];
  scope?: PassageRange[];
};

const PROPOSAL_TTL_MS = 10 * 60 * 1000;
const MAX_STORED_PROPOSALS = 100;

type StoredEntry = { proposal: StoredProposal; expiresAt: number };

const store = new Map<string, StoredEntry>();

function pruneExpired(now: number): void {
  for (const [id, entry] of store) {
    if (entry.expiresAt <= now) store.delete(id);
  }
}

export function storeProposal(proposal: StoredProposal, ttlMs: number = PROPOSAL_TTL_MS): string {
  assert.integer(proposal.postId, "Proposal post id must be an integer");
  assert.integer(proposal.basedOnVersion, "Proposal version must be an integer");
  assert.array(proposal.selectedBlockIds, "Proposal selected block ids must be an array");
  assert.array(proposal.changes, "Proposal changes must be an array");
  const now = Date.now();
  pruneExpired(now);
  while (store.size >= MAX_STORED_PROPOSALS) {
    const oldest = store.keys().next().value;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
  const id = randomUUID();
  store.set(id, { proposal, expiresAt: now + ttlMs });
  return id;
}

export function consumeProposal(id: string, postId?: number): StoredProposal | null {
  assert.notEmpty(id, "Proposal id must not be empty");
  const entry = store.get(id);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    store.delete(id);
    return null;
  }
  if (postId !== undefined && postId !== entry.proposal.postId) return null;
  store.delete(id);
  return entry.proposal;
}
