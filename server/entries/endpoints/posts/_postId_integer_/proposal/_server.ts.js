import { i as json, t as error } from "../../../../../chunks/exports.js";
import { c as getPostAiSettings, h as listAiRoutes, s as getGlobalAiSettings, u as getPostDocument, y as postBlockText } from "../../../../../chunks/db.js";
import { n as isValidPassageRange, r as passageText } from "../../../../../chunks/passage-scope.js";
import { n as storeProposal } from "../../../../../chunks/proposal-store.js";
import { t as K } from "../../../../../chunks/dist.js";
import { spawn } from "node:child_process";
import { n as ensureOmpSafetyArgs, t as buildAcpEnv } from "../../../../../chunks/acp-env.js";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
// src/lib/server/ai/proposal-service.ts
var NON_EDITABLE_BLOCK_TYPES = /* @__PURE__ */ new Set([
	"table",
	"divider",
	"image"
]);
var ProposalServiceError = class extends Error {
	status;
	constructor(status, message, options) {
		super(message, options);
		this.status = status;
	}
};
function normalizeInstruction(value) {
	if (typeof value !== "string") throw new ProposalServiceError(400, "Invalid instruction");
	const trimmed = value.trim();
	if (!trimmed) throw new ProposalServiceError(400, "Instruction is required");
	if (trimmed.length > 4e3) throw new ProposalServiceError(400, "Instruction is too long");
	return trimmed;
}
function normalizeSelectedBlockIds(value) {
	if (!Array.isArray(value) || value.length === 0) throw new ProposalServiceError(400, "Invalid selectedBlockIds");
	const ids = [];
	const seen = /* @__PURE__ */ new Set();
	for (const id of value) {
		if (typeof id !== "string" || id.length === 0) throw new ProposalServiceError(400, "Invalid selectedBlockIds");
		if (seen.has(id)) throw new ProposalServiceError(400, "Invalid selectedBlockIds");
		seen.add(id);
		ids.push(id);
	}
	return ids;
}
function normalizeScope(value) {
	if (!Array.isArray(value) || value.length === 0) throw new ProposalServiceError(400, "Invalid scope");
	const ranges = [];
	const seen = /* @__PURE__ */ new Set();
	for (const rawRange of value) {
		if (typeof rawRange !== "object" || rawRange === null || Array.isArray(rawRange)) throw new ProposalServiceError(400, "Invalid scope");
		const range = rawRange;
		if (typeof range.blockId !== "string" || range.blockId.length === 0) throw new ProposalServiceError(400, "Invalid scope");
		if (typeof range.start !== "number" || typeof range.end !== "number" || !Number.isInteger(range.start) || !Number.isInteger(range.end)) throw new ProposalServiceError(400, "Invalid scope");
		if (seen.has(range.blockId)) throw new ProposalServiceError(400, "Invalid scope");
		seen.add(range.blockId);
		ranges.push({
			blockId: range.blockId,
			start: range.start,
			end: range.end
		});
	}
	return ranges;
}
function normalizeGuidance(value) {
	if (value === void 0) return void 0;
	if (typeof value !== "object" || value === null || Array.isArray(value)) throw new ProposalServiceError(400, "Invalid guidance");
	const guidance = value;
	const tone = typeof guidance.tone === "string" ? guidance.tone.trim() : "";
	const guidelines = typeof guidance.guidelines === "string" ? guidance.guidelines.trim() : "";
	if (!tone && !guidelines) return void 0;
	return {
		tone,
		guidelines
	};
}
function normalizeVersion(value) {
	if (typeof value !== "number" || !Number.isInteger(value) || !Number.isSafeInteger(value) || value < 1) throw new ProposalServiceError(400, "Invalid version");
	return value;
}
function toWriterBlock(block) {
	return {
		id: block.id,
		type: block.type,
		text: postBlockText(block)
	};
}
function validateWriterChanges(args) {
	const { selectedBlockIds, blocksById, passageTexts, changes } = args;
	if (!Array.isArray(changes) || changes.length !== selectedBlockIds.length) throw new ProposalServiceError(502, "Proposal writer returned invalid changes");
	const seen = /* @__PURE__ */ new Set();
	const selectedSet = new Set(selectedBlockIds);
	const normalized = [];
	for (const rawChange of changes) {
		if (typeof rawChange !== "object" || rawChange === null || Array.isArray(rawChange)) throw new ProposalServiceError(502, "Proposal writer returned invalid changes");
		const change = rawChange;
		if (typeof change.blockId !== "string" || change.blockId.length === 0) throw new ProposalServiceError(502, "Proposal writer returned invalid changes");
		if (typeof change.text !== "string") throw new ProposalServiceError(502, "Proposal writer returned invalid changes");
		if (seen.has(change.blockId)) throw new ProposalServiceError(502, "Proposal writer returned duplicate changes");
		if (!selectedSet.has(change.blockId)) throw new ProposalServiceError(502, "Proposal writer changed a non-selected block");
		const block = blocksById.get(change.blockId);
		if (!block) throw new ProposalServiceError(400, "Selected block not found");
		if (NON_EDITABLE_BLOCK_TYPES.has(block.type)) throw new ProposalServiceError(502, "Proposal writer changed a non-editable block");
		seen.add(change.blockId);
		normalized.push({
			blockId: change.blockId,
			type: block.type,
			beforeText: passageTexts?.get(change.blockId) ?? postBlockText(block),
			afterText: change.text
		});
	}
	return selectedBlockIds.map((id) => {
		const change = normalized.find((entry) => entry.blockId === id);
		if (!change) throw new ProposalServiceError(502, "Proposal writer omitted a selected block");
		return change;
	});
}
function editableBlock(blocksById, id) {
	const block = blocksById.get(id);
	if (!block) throw new ProposalServiceError(400, "Selected block not found");
	if (NON_EDITABLE_BLOCK_TYPES.has(block.type)) throw new ProposalServiceError(400, "Selected block type is not editable");
	return block;
}
function buildSelectedBlocks(blocksById, scope, selectedBlockIds) {
	const selectedBlocks = [];
	const passageTexts = /* @__PURE__ */ new Map();
	if (scope) {
		for (const range of scope) {
			const block = editableBlock(blocksById, range.blockId);
			if (!isValidPassageRange(block, range)) throw new ProposalServiceError(400, "Invalid passage scope");
			const text = passageText(block, range);
			passageTexts.set(range.blockId, text);
			selectedBlocks.push({
				id: block.id,
				type: block.type,
				text
			});
		}
		return {
			selectedBlocks,
			passageTexts
		};
	}
	for (const id of selectedBlockIds) selectedBlocks.push(toWriterBlock(editableBlock(blocksById, id)));
	return {
		selectedBlocks,
		passageTexts
	};
}
var ProposalService = class {
	#writer;
	#getDocument;
	constructor(deps) {
		this.#writer = deps.writer;
		this.#getDocument = deps.getDocument ?? getPostDocument;
	}
	async generateProposal(input) {
		const version = normalizeVersion(input.version);
		const instruction = normalizeInstruction(input.instruction);
		const guidance = normalizeGuidance(input.guidance);
		const scope = input.scope !== void 0 ? normalizeScope(input.scope) : void 0;
		const selectedBlockIds = scope ? scope.map((range) => range.blockId) : normalizeSelectedBlockIds(input.selectedBlockIds);
		const current = this.#getDocument(input.postId);
		if (!current) throw new ProposalServiceError(404, "Document not found");
		if (current.version !== version) throw new ProposalServiceError(409, "Document version conflict");
		const blocksById = /* @__PURE__ */ new Map();
		for (const block of current.document.blocks) blocksById.set(block.id, block);
		const { selectedBlocks, passageTexts } = buildSelectedBlocks(blocksById, scope, selectedBlockIds);
		let writerResult;
		try {
			writerResult = await this.#writer.generateProposal({
				postId: input.postId,
				instruction,
				selectedBlocks,
				document: {
					version: 5,
					blocks: current.document.blocks.map(toWriterBlock)
				},
				...guidance ? { guidance } : {},
				...input.model ? { model: input.model } : {},
				...input.thinking ? { thinking: input.thinking } : {},
				...input.mode ? { mode: input.mode } : {}
			});
		} catch (error) {
			if (error instanceof ProposalServiceError) throw error;
			throw new ProposalServiceError(502, "Proposal generation failed", { cause: error });
		}
		const changes = validateWriterChanges({
			selectedBlockIds,
			blocksById,
			passageTexts: scope ? passageTexts : void 0,
			changes: writerResult.changes
		});
		return {
			proposalId: storeProposal({
				postId: input.postId,
				basedOnVersion: current.version,
				selectedBlockIds,
				changes,
				...scope ? { scope } : {}
			}),
			postId: input.postId,
			basedOnVersion: current.version,
			instruction,
			selectedBlockIds,
			changes,
			...scope ? { scope } : {}
		};
	}
};
// src/lib/server/effective-ai-settings.ts
function activeRouteById(routes, id) {
	if (!id) return void 0;
	const route = routes.find((candidate) => candidate.id === id);
	return route?.active ? route : void 0;
}
function resolveModelSelection(post, global, route) {
	return {
		model: (post.override ? post.model : global.model) || route?.model || "",
		thinking: post.override ? post.thinking : global.thinking,
		mode: post.override ? post.mode : global.mode
	};
}
function resolveEffectiveAiSettings(postId, deps = {
	getPostAiSettings,
	getGlobalAiSettings,
	listAiRoutes
}) {
	K.integer(postId, "Post id must be an integer");
	K.greaterOrEqual(postId, 1, "Post id must be positive");
	const post = deps.getPostAiSettings(postId);
	const global = deps.getGlobalAiSettings();
	const routes = deps.listAiRoutes();
	K.array(routes, "AI routes must be an array");
	const overrideRoute = post.override ? activeRouteById(routes, post.routeId) : void 0;
	const globalRoute = activeRouteById(routes, global.routeId);
	const defaultRoute = routes.find((candidate) => candidate.isDefault && candidate.active);
	const firstActive = routes.find((candidate) => candidate.active);
	const route = overrideRoute ?? globalRoute ?? defaultRoute ?? firstActive ?? null;
	return {
		route,
		routeSource: overrideRoute ? "override" : globalRoute ? "global" : defaultRoute ? "default" : firstActive ? "first-active" : "none",
		...resolveModelSelection(post, global, route),
		tone: post.toneOverride ? post.tone : global.tone,
		guidelines: post.toneOverride ? post.guidelines : global.guidelines,
		toneOverride: post.toneOverride
	};
}
// src/lib/server/ai/proposal-writer.ts
var ACP_PROTOCOL_VERSION = 1;
var DEFAULT_TIMEOUT_MS = 12e4;
var MAX_PROMPT_TEXT_BYTES = 1e6;
function asRecord(value) {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
	return value;
}
function isJsonRpcResponse(value) {
	const record = asRecord(value);
	if (!record) return false;
	if (record.jsonrpc !== "2.0") return false;
	if (typeof record.id !== "number") return false;
	return "result" in record || "error" in record;
}
function isJsonRpcRequest(value) {
	const record = asRecord(value);
	if (!record) return false;
	if (record.jsonrpc !== "2.0") return false;
	return typeof record.method === "string";
}
function extractJsonObject(text) {
	const trimmed = text.trim();
	if (!trimmed) throw new Error("ACP writer returned an empty response");
	try {
		return JSON.parse(trimmed);
	} catch {}
	const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	if (fenced?.[1]) try {
		return JSON.parse(fenced[1].trim());
	} catch {}
	const firstBrace = trimmed.indexOf("{");
	const lastBrace = trimmed.lastIndexOf("}");
	if (firstBrace !== -1 && lastBrace > firstBrace) {
		const candidate = trimmed.slice(firstBrace, lastBrace + 1);
		return JSON.parse(candidate);
	}
	throw new Error("ACP writer returned invalid JSON");
}
function parseWriterResult(value) {
	const record = asRecord(value);
	if (!record) throw new Error("ACP writer response must be a JSON object");
	const changesValue = record.changes;
	if (!Array.isArray(changesValue)) throw new Error("ACP writer response must include changes");
	const changes = [];
	for (const rawChange of changesValue) {
		const change = asRecord(rawChange);
		if (!change) throw new Error("ACP writer change must be an object");
		if (typeof change.blockId !== "string" || change.blockId.length === 0) throw new Error("ACP writer change blockId must be a string");
		if (typeof change.text !== "string") throw new Error("ACP writer change text must be a string");
		changes.push({
			blockId: change.blockId,
			text: change.text
		});
	}
	return { changes };
}
function buildProposalPrompt(input) {
	const selectedIds = input.selectedBlocks.map((block) => block.id);
	const guidanceLines = [];
	if (input.guidance?.tone) guidanceLines.push(`Tone (steering only, not a hard requirement): ${input.guidance.tone}`);
	if (input.guidance?.guidelines) guidanceLines.push(`Writing guidelines: ${input.guidance.guidelines}`);
	if (input.thinking) guidanceLines.push(`Thinking level (steering only, not a hard requirement): ${input.thinking}`);
	if (input.mode) guidanceLines.push(`Mode (steering only, not a hard requirement): ${input.mode}`);
	return [
		"You are rewriting selected blocks in a blog post. Return JSON only.",
		"",
		"Rules:",
		"- Rewrite only the selected block IDs.",
		"- Do not add, remove, reorder, split, merge, or retype blocks.",
		"- Preserve meaning unless the instruction asks to change it.",
		"- Return JSON only with this exact shape:",
		"{\"changes\":[{\"blockId\":\"<selected-block-id>\",\"text\":\"<proposed text>\"}]}",
		"- Include one change for every selected block ID.",
		"- Do not include markdown fences or commentary.",
		...guidanceLines.length > 0 ? [
			"",
			"Guidance:",
			...guidanceLines
		] : [],
		"",
		"Instruction:",
		input.instruction,
		"",
		"Selected block IDs (JSON):",
		JSON.stringify(selectedIds),
		"",
		"Full article blocks for context (do not rewrite unselected blocks):",
		JSON.stringify(input.document.blocks),
		"",
		"Selected blocks to rewrite (current text):",
		JSON.stringify(input.selectedBlocks)
	].join("\n");
}
var DEFAULT_OMP_ARGS = [
	"--no-tools",
	"--no-extensions",
	"--no-hooks",
	"--no-skills",
	"--no-lsp",
	"--no-pty",
	"acp"
];
var AcpProposalWriter = class {
	#command;
	#args;
	#timeoutMs;
	#useDefaultOmpConfig;
	#env;
	constructor(options) {
		this.#command = options?.command ?? "omp";
		this.#args = options?.command !== void 0 || options?.args !== void 0 ? options.args ?? [] : DEFAULT_OMP_ARGS;
		this.#timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
		this.#useDefaultOmpConfig = options?.command === void 0 && options?.args === void 0;
		this.#env = options?.env ?? {};
	}
	async generateProposal(input) {
		const tempDir = this.#useDefaultOmpConfig ? mkdtempSync(join(tmpdir(), "omp-proposal-writer-")) : void 0;
		const configPath = tempDir ? join(tempDir, "writer-config.yml") : void 0;
		if (configPath) writeFileSync(configPath, "# ephemeral OMP proposal writer config\n", "utf8");
		const defaultArgs = configPath ? [
			"--config",
			configPath,
			...DEFAULT_OMP_ARGS
		] : ensureOmpSafetyArgs(this.#command, this.#args);
		const child = spawn(this.#command, defaultArgs, {
			stdio: [
				"pipe",
				"pipe",
				"pipe"
			],
			shell: false,
			env: buildAcpEnv(process.env, this.#env)
		});
		const pending = /* @__PURE__ */ new Map();
		let nextId = 1;
		let stderr = "";
		let settled = false;
		let timeout;
		let promptText = "";
		const fail = (error) => {
			if (settled) return;
			settled = true;
			if (timeout) clearTimeout(timeout);
			for (const request of pending.values()) request.reject(error);
			pending.clear();
			if (!child.killed) child.kill("SIGTERM");
		};
		const succeedCleanup = () => {
			if (timeout) clearTimeout(timeout);
			settled = true;
			if (!child.killed) child.kill("SIGTERM");
		};
		const rejectAll = (error) => {
			for (const request of pending.values()) request.reject(error);
			pending.clear();
			fail(error);
		};
		const send = (message) => {
			if (!child.stdin || child.stdin.destroyed) throw new Error("ACP writer stdin is unavailable");
			child.stdin.write(`${JSON.stringify(message)}\n`);
		};
		const sendRequest = (method, params) => {
			const id = nextId++;
			return new Promise((resolvePromise, rejectPromise) => {
				pending.set(id, {
					resolve: resolvePromise,
					reject: rejectPromise
				});
				try {
					send({
						jsonrpc: "2.0",
						id,
						method,
						params
					});
				} catch (error) {
					pending.delete(id);
					rejectPromise(error instanceof Error ? error : new Error(String(error)));
				}
			});
		};
		const sendErrorResponse = (id, message) => {
			send({
				jsonrpc: "2.0",
				id,
				error: {
					code: -32601,
					message
				}
			});
		};
		child.stderr?.setEncoding("utf8");
		child.stderr?.on("data", (chunk) => {
			if (stderr.length < 4e3) stderr += chunk.slice(0, 4e3 - stderr.length);
		});
		const lines = createInterface({ input: child.stdout });
		lines.on("line", (line) => {
			if (settled) return;
			const trimmed = line.trim();
			if (!trimmed) return;
			let message;
			try {
				message = JSON.parse(trimmed);
			} catch {
				return;
			}
			if (isJsonRpcResponse(message)) {
				const pendingRequest = pending.get(message.id);
				if (!pendingRequest) return;
				pending.delete(message.id);
				if ("error" in message) pendingRequest.reject(new Error(message.error.message || "ACP writer request failed"));
				else pendingRequest.resolve(message.result);
				return;
			}
			if (!isJsonRpcRequest(message)) return;
			if (typeof message.id === "number" && typeof message.method === "string") {
				try {
					sendErrorResponse(message.id, `Unsupported ACP method: ${message.method}`);
				} catch {}
				return;
			}
			if (message.method === "session/update") {
				const update = asRecord(message.params)?.update;
				if (update?.sessionUpdate === "agent_message_chunk" && update.content?.type === "text" && typeof update.content.text === "string") {
					promptText += update.content.text;
					if (Buffer.byteLength(promptText, "utf8") > MAX_PROMPT_TEXT_BYTES) rejectAll(/* @__PURE__ */ new Error("ACP writer response exceeded the size limit"));
				}
			}
		});
		const exitPromise = new Promise((_, rejectPromise) => {
			child.once("error", (error) => {
				rejectPromise(error instanceof Error ? error : new Error(String(error)));
			});
			child.once("close", (code, signal) => {
				if (settled) return;
				const detail = stderr.trim();
				const suffix = detail ? `: ${detail}` : "";
				rejectPromise(/* @__PURE__ */ new Error(`ACP writer exited before completing (code=${String(code)}, signal=${String(signal)})${suffix}`));
			});
		});
		timeout = setTimeout(() => {
			rejectAll(/* @__PURE__ */ new Error("ACP writer timed out"));
		}, this.#timeoutMs);
		try {
			const run = async () => {
				await sendRequest("initialize", {
					protocolVersion: ACP_PROTOCOL_VERSION,
					clientCapabilities: {},
					clientInfo: {
						name: "ai-content-writer-proposal",
						version: "0.1.0"
					}
				});
				const sessionId = asRecord(await sendRequest("session/new", {
					cwd: process.cwd(),
					mcpServers: [],
					...input.model ? { modelId: input.model } : {}
				}))?.sessionId;
				if (typeof sessionId !== "string" || sessionId.length === 0) throw new Error("ACP writer did not return a sessionId");
				const stopReason = asRecord(await sendRequest("session/prompt", {
					sessionId,
					prompt: [{
						type: "text",
						text: buildProposalPrompt(input)
					}]
				}))?.stopReason;
				if (stopReason !== "end_turn") throw new Error(`ACP writer stopped unexpectedly: ${String(stopReason)}`);
				return parseWriterResult(extractJsonObject(promptText));
			};
			const result = await Promise.race([run(), exitPromise]);
			succeedCleanup();
			return result;
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			const detail = stderr.trim();
			const wrapped = detail && !message.includes(detail) ? /* @__PURE__ */ new Error(`${message}: ${detail}`) : error instanceof Error ? error : new Error(message);
			fail(wrapped);
			throw wrapped;
		} finally {
			try {
				child.stdin?.end();
			} catch {}
			lines.close();
			if (tempDir) rmSync(tempDir, {
				recursive: true,
				force: true
			});
		}
	}
};
function createAcpProposalWriter(options) {
	return new AcpProposalWriter(options);
}
// src/lib/server/ai/proposal-generation.ts
async function generateProposalForPost(postId, input) {
	const effective = resolveEffectiveAiSettings(postId);
	if (!effective.route) throw new ProposalServiceError(503, "No AI route configured");
	return new ProposalService({ writer: createAcpProposalWriter({
		command: effective.route.command,
		args: effective.route.args,
		env: effective.route.env
	}) }).generateProposal({
		postId,
		version: input.version,
		instruction: input.instruction,
		...input.scope ? { scope: input.scope } : { selectedBlockIds: input.selectedBlockIds ?? [] },
		guidance: {
			tone: effective.tone,
			guidelines: effective.guidelines
		},
		model: effective.model,
		thinking: effective.thinking,
		mode: effective.mode
	});
}
// src/routes/posts/[postId=integer]/proposal/+server.ts
var POST = async ({ params, request }) => {
	const postId = Number(params.postId);
	if (!Number.isSafeInteger(postId) || postId < 1) error(400, "Invalid post id");
	let payload;
	try {
		payload = await request.json();
	} catch {
		error(400, "Invalid JSON body");
	}
	if (typeof payload !== "object" || payload === null || Array.isArray(payload)) error(400, "Invalid request body");
	const body = payload;
	try {
		const result = await generateProposalForPost(postId, {
			version: body.version,
			instruction: body.instruction,
			...Array.isArray(body.scope) ? { scope: body.scope } : { selectedBlockIds: body.selectedBlockIds }
		});
		return json(result);
	} catch (cause) {
		if (cause instanceof ProposalServiceError) error(cause.status, cause.message);
		error(502, "Proposal generation failed");
	}
};
export { POST };

//# sourceMappingURL=_server.ts.js.map