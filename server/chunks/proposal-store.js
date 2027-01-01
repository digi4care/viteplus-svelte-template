import { randomUUID } from "node:crypto";
import { t as K } from "./dist.js";
// src/lib/server/ai/proposal-store.ts
var PROPOSAL_TTL_MS = 6e5;
var MAX_STORED_PROPOSALS = 100;
var store = /* @__PURE__ */ new Map();
function pruneExpired(now) {
	for (const [id, entry] of store) if (entry.expiresAt <= now) store.delete(id);
}
function storeProposal(proposal, ttlMs = PROPOSAL_TTL_MS) {
	K.integer(proposal.postId, "Proposal post id must be an integer");
	K.integer(proposal.basedOnVersion, "Proposal version must be an integer");
	K.array(proposal.selectedBlockIds, "Proposal selected block ids must be an array");
	K.array(proposal.changes, "Proposal changes must be an array");
	const now = Date.now();
	pruneExpired(now);
	while (store.size >= MAX_STORED_PROPOSALS) {
		const oldest = store.keys().next().value;
		if (oldest === void 0) break;
		store.delete(oldest);
	}
	const id = randomUUID();
	store.set(id, {
		proposal,
		expiresAt: now + ttlMs
	});
	return id;
}
function consumeProposal(id, postId) {
	K.notEmpty(id, "Proposal id must not be empty");
	const entry = store.get(id);
	if (!entry) return null;
	if (entry.expiresAt <= Date.now()) {
		store.delete(id);
		return null;
	}
	if (postId !== void 0 && postId !== entry.proposal.postId) return null;
	store.delete(id);
	return entry.proposal;
}
export { storeProposal as n, consumeProposal as t };

//# sourceMappingURL=proposal-store.js.map