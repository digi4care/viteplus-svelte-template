import { i as json, t as error } from "../../../../../../chunks/exports.js";
import { u as getPostDocument, w as savePostDocument, y as postBlockText } from "../../../../../../chunks/db.js";
import { n as parseInline } from "../../../../../../chunks/markdown.js";
import { n as isValidPassageRange, r as passageText, t as applyPassageReplacement } from "../../../../../../chunks/passage-scope.js";
import { t as consumeProposal } from "../../../../../../chunks/proposal-store.js";
// src/routes/posts/[postId=integer]/proposal/accept/+server.ts
var NON_EDITABLE_BLOCK_TYPES = /* @__PURE__ */ new Set([
	"table",
	"divider",
	"image"
]);
function parseProposalId(value) {
	if (typeof value !== "object" || value === null || Array.isArray(value)) error(400, "Invalid request body");
	const proposalId = value.proposalId;
	if (typeof proposalId !== "string" || proposalId.length === 0) error(400, "Invalid proposal id");
	return proposalId;
}
function validateChangeAgainstBlock(change, block, range) {
	if (change.type !== block.type || NON_EDITABLE_BLOCK_TYPES.has(block.type)) error(409, "Proposal target mismatch");
	if (range) {
		if (!isValidPassageRange(block, range) || change.beforeText !== passageText(block, range)) error(409, "Proposal target mismatch");
	} else if (change.beforeText !== postBlockText(block)) error(409, "Proposal target mismatch");
}
function validateStoredProposal(proposal, current) {
	if (current.version !== proposal.basedOnVersion) error(409, "Document version conflict");
	const changesById = new Map(proposal.changes.map((change) => [change.blockId, change]));
	if (changesById.size !== proposal.changes.length || changesById.size !== proposal.selectedBlockIds.length || !proposal.selectedBlockIds.every((id) => changesById.has(id))) error(400, "Proposal selection mismatch");
	const scopeById = new Map((proposal.scope ?? []).map((range) => [range.blockId, range]));
	if (proposal.scope && scopeById.size !== proposal.selectedBlockIds.length) error(400, "Proposal selection mismatch");
	for (const selectedId of proposal.selectedBlockIds) {
		const block = current.document.blocks.find((candidate) => candidate.id === selectedId);
		const change = changesById.get(selectedId);
		if (!block || !change) error(400, "Proposal target block not found");
		validateChangeAgainstBlock(change, block, scopeById.get(selectedId));
	}
}
var POST = async ({ params, request }) => {
	const postId = Number(params.postId);
	if (!Number.isSafeInteger(postId) || postId < 1) error(400, "Invalid post id");
	let payload;
	try {
		payload = await request.json();
	} catch {
		error(400, "Invalid JSON body");
	}
	const proposalId = parseProposalId(payload);
	const current = getPostDocument(postId);
	if (!current) error(404, "Document not found");
	const proposal = consumeProposal(proposalId, postId);
	if (!proposal) error(404, "Proposal not found");
	validateStoredProposal(proposal, current);
	const changesById = new Map(proposal.changes.map((change) => [change.blockId, change]));
	const scopeById = new Map((proposal.scope ?? []).map((range) => [range.blockId, range]));
	const nextDocument = {
		version: 5,
		blocks: current.document.blocks.map((block) => {
			const change = changesById.get(block.id);
			if (!change) return block;
			const range = scopeById.get(block.id);
			if (range) return applyPassageReplacement(block, range, change.afterText);
			if (block.type === "list" || block.type === "ordered-list") return {
				...block,
				items: change.afterText.split("\n").map((line) => parseInline(line))
			};
			if (block.type === "task-list") return {
				...block,
				items: change.afterText.split("\n").map((text, index) => ({
					text: parseInline(text),
					checked: block.items[index]?.checked ?? false
				}))
			};
			if (block.type === "code") return {
				...block,
				text: change.afterText
			};
			return {
				...block,
				segments: parseInline(change.afterText)
			};
		})
	};
	const saved = savePostDocument(postId, proposal.basedOnVersion, nextDocument);
	if (!saved) error(409, "Document version conflict");
	return json({
		version: saved.version,
		document: saved.document,
		appliedBlockIds: proposal.selectedBlockIds
	});
};
export { POST };

//# sourceMappingURL=_server.ts.js.map