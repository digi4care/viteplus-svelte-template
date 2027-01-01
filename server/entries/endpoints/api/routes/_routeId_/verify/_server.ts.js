import { i as json, t as error } from "../../../../../../chunks/exports.js";
import { spawn } from "node:child_process";
import { t as buildAcpEnv } from "../../../../../../chunks/acp-env.js";
import { h as listAiRoutes, m as listAiClients } from "../../../../../../chunks/db.js";
import { a as validateResourceId } from "../../../../../../chunks/ai-settings-validation.js";
// src/lib/server/acp-discovery.ts
var MAX_DISCOVERY_BUFFER_BYTES = 1e6;
function isRecord(value) {
	return typeof value === "object" && value !== null;
}
function modelNames(value) {
	if (!Array.isArray(value)) return [];
	return value.flatMap((model) => {
		if (!isRecord(model)) return [];
		const id = typeof model.modelId === "string" ? model.modelId : model.id;
		return typeof id === "string" && id.length > 0 ? [id] : [];
	});
}
async function discoverRoute(route) {
	if (!route.active) return {
		status: "unverified",
		message: "Route is inactive."
	};
	if (!route.command.trim()) return {
		status: "unverified",
		message: "Route command is empty."
	};
	const peer = spawn(route.command, route.args, {
		env: buildAcpEnv(process.env, route.env),
		shell: false,
		stdio: [
			"pipe",
			"pipe",
			"ignore"
		]
	});
	const deadline = AbortSignal.timeout(6e3);
	try {
		return await new Promise((resolve) => {
			let buffer = "";
			let nextId = 1;
			let stage = "initialize";
			let settled = false;
			const finish = (result) => {
				if (settled) return;
				settled = true;
				peer.kill();
				resolve(result);
			};
			const send = (method, params) => {
				const id = nextId++;
				peer.stdin.write(`${JSON.stringify({
					jsonrpc: "2.0",
					id,
					method,
					params
				})}\n`);
			};
			const notify = (method) => {
				peer.stdin.write(`${JSON.stringify({
					jsonrpc: "2.0",
					method
				})}\n`);
			};
			deadline.addEventListener("abort", () => finish({
				status: "unverified",
				message: "ACP discovery timed out."
			}), { once: true });
			peer.once("error", () => finish({
				status: "unverified",
				message: "Route command could not be started."
			}));
			peer.once("close", () => finish({
				status: "unverified",
				message: "Peer closed before ACP discovery completed."
			}));
			peer.stdout.on("data", (chunk) => {
				buffer += chunk.toString("utf8");
				if (Buffer.byteLength(buffer, "utf8") > MAX_DISCOVERY_BUFFER_BYTES) {
					finish({
						status: "unverified",
						message: "Peer output exceeded the size limit."
					});
					return;
				}
				let newline = buffer.indexOf("\n");
				while (newline >= 0) {
					const line = buffer.slice(0, newline).trim();
					buffer = buffer.slice(newline + 1);
					newline = buffer.indexOf("\n");
					let message;
					try {
						message = JSON.parse(line);
					} catch {
						continue;
					}
					if (!isRecord(message) || message.id !== (stage === "initialize" ? 1 : 2)) continue;
					if ("error" in message) {
						finish({
							status: "unverified",
							message: "Peer rejected ACP discovery."
						});
						return;
					}
					if (stage === "initialize") {
						stage = "session";
						notify("notifications/initialized");
						send("session/new", {
							cwd: process.cwd(),
							mcpServers: []
						});
						continue;
					}
					const result = message.result;
					const modelData = isRecord(result) ? result.models : void 0;
					const models = modelNames(isRecord(modelData) ? modelData.availableModels : modelData);
					const thinkingData = isRecord(modelData) ? modelData.thinkingLevels : void 0;
					const thinking = Array.isArray(thinkingData) ? thinkingData.filter((level) => typeof level === "string") : [];
					finish({
						status: "verified",
						models,
						thinking
					});
				}
			});
			peer.stdin.on("error", () => finish({
				status: "unverified",
				message: "Peer closed its ACP input."
			}));
			send("initialize", {
				protocolVersion: 1,
				clientInfo: {
					name: "Draftroom",
					version: "0.1.0"
				},
				clientCapabilities: {}
			});
		});
	} catch (cause) {
		peer.kill();
		throw cause;
	}
}
// src/routes/api/routes/[routeId]/verify/+server.ts
var POST = async ({ params }) => {
	const id = validateResourceId(params.routeId, "Route id");
	const route = listAiRoutes().find((item) => item.id === id);
	if (!route) error(404, "Route not found");
	const client = listAiClients().find((item) => item.id === route.clientId);
	if (!client) error(409, "Route client is unavailable");
	if (!client.active) return json({
		status: "unverified",
		message: "Client is inactive."
	});
	return json(await discoverRoute(route));
};
export { POST };

//# sourceMappingURL=_server.ts.js.map