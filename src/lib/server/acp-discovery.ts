import { spawn } from "node:child_process";
import { buildAcpEnv } from "#lib/server/acp-env";
import type { AiRoute } from "#lib/server/db";

const MAX_DISCOVERY_BUFFER_BYTES = 1_000_000;

type DiscoveryResult =
  | { status: "verified"; models: string[]; thinking: string[] }
  | { status: "unverified"; message: string };

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null;
}

function modelNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((model) => {
    if (!isRecord(model)) return [];
    const id = typeof model.modelId === "string" ? model.modelId : model.id;
    return typeof id === "string" && id.length > 0 ? [id] : [];
  });
}

export async function discoverRoute(route: AiRoute): Promise<DiscoveryResult> {
  if (!route.active) return { status: "unverified", message: "Route is inactive." };
  if (!route.command.trim()) return { status: "unverified", message: "Route command is empty." };

  const peer = spawn(route.command, route.args, {
    env: buildAcpEnv(process.env, route.env),
    shell: false,
    stdio: ["pipe", "pipe", "ignore"],
  });
  const deadline = AbortSignal.timeout(6000);

  try {
    return await new Promise<DiscoveryResult>((resolve) => {
      let buffer = "";
      let nextId = 1;
      let stage: "initialize" | "session" = "initialize";
      let settled = false;
      const finish = (result: DiscoveryResult) => {
        if (settled) return;
        settled = true;
        peer.kill();
        resolve(result);
      };
      const send = (method: string, params: JsonRecord) => {
        const id = nextId++;
        peer.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
      };
      const notify = (method: string) => {
        peer.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method })}\n`);
      };

      deadline.addEventListener(
        "abort",
        () => finish({ status: "unverified", message: "ACP discovery timed out." }),
        { once: true },
      );
      peer.once("error", () =>
        finish({ status: "unverified", message: "Route command could not be started." }),
      );
      peer.once("close", () =>
        finish({ status: "unverified", message: "Peer closed before ACP discovery completed." }),
      );
      peer.stdout.on("data", (chunk: Buffer) => {
        buffer += chunk.toString("utf8");
        if (Buffer.byteLength(buffer, "utf8") > MAX_DISCOVERY_BUFFER_BYTES) {
          finish({ status: "unverified", message: "Peer output exceeded the size limit." });
          return;
        }
        let newline = buffer.indexOf("\n");
        while (newline >= 0) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          newline = buffer.indexOf("\n");
          let message: unknown;
          try {
            message = JSON.parse(line) as unknown;
          } catch {
            continue;
          }
          if (!isRecord(message) || message.id !== (stage === "initialize" ? 1 : 2)) continue;
          if ("error" in message) {
            finish({ status: "unverified", message: "Peer rejected ACP discovery." });
            return;
          }
          if (stage === "initialize") {
            stage = "session";
            notify("notifications/initialized");
            send("session/new", { cwd: process.cwd(), mcpServers: [] });
            continue;
          }
          const result = message.result;
          const modelData = isRecord(result) ? result.models : undefined;
          const available = isRecord(modelData) ? modelData.availableModels : modelData;
          const models = modelNames(available);
          const thinkingData = isRecord(modelData) ? modelData.thinkingLevels : undefined;
          const thinking = Array.isArray(thinkingData)
            ? thinkingData.filter((level): level is string => typeof level === "string")
            : [];
          finish({ status: "verified", models, thinking });
        }
      });

      peer.stdin.on("error", () =>
        finish({ status: "unverified", message: "Peer closed its ACP input." }),
      );
      send("initialize", {
        protocolVersion: 1,
        clientInfo: { name: "Draftroom", version: "0.1.0" },
        clientCapabilities: {},
      });
    });
  } catch (cause) {
    peer.kill();
    throw cause;
  }
}
