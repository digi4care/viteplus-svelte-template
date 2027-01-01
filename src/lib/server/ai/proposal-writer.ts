import { spawn } from "node:child_process";
import { buildAcpEnv, ensureOmpSafetyArgs } from "#lib/server/acp-env";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

export type ProposalWriterBlock = {
  id: string;
  type:
    | "paragraph"
    | "heading"
    | "quote"
    | "list"
    | "ordered-list"
    | "task-list"
    | "code"
    | "table"
    | "image"
    | "divider";
  text: string;
};

export type ProposalWriterInput = {
  postId: number;
  instruction: string;
  selectedBlocks: ProposalWriterBlock[];
  document: {
    version: 5;
    blocks: ProposalWriterBlock[];
  };
  guidance?: { tone: string; guidelines: string };
  model?: string;
  thinking?: string;
  mode?: string;
};

type ProposalWriterChange = {
  blockId: string;
  text: string;
};

type ProposalWriterResult = {
  changes: ProposalWriterChange[];
};

export interface ProposalWriter {
  generateProposal(input: ProposalWriterInput): Promise<ProposalWriterResult>;
}

type JsonRpcId = number;

type JsonRpcSuccess = {
  jsonrpc: "2.0";
  id: JsonRpcId;
  result: unknown;
};

type JsonRpcError = {
  jsonrpc: "2.0";
  id: JsonRpcId;
  error: { code?: number; message?: string; data?: unknown };
};

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id?: JsonRpcId;
  method?: string;
  params?: unknown;
};

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
};

type SessionUpdateParams = {
  update?: {
    sessionUpdate?: string;
    content?: { type?: string; text?: string };
  };
};

const ACP_PROTOCOL_VERSION = 1;
const DEFAULT_TIMEOUT_MS = 120_000;
const MAX_PROMPT_TEXT_BYTES = 1_000_000;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function isJsonRpcResponse(value: unknown): value is JsonRpcSuccess | JsonRpcError {
  const record = asRecord(value);
  if (!record) return false;
  if (record.jsonrpc !== "2.0") return false;
  if (typeof record.id !== "number") return false;
  return "result" in record || "error" in record;
}

function isJsonRpcRequest(value: unknown): value is JsonRpcRequest {
  const record = asRecord(value);
  if (!record) return false;
  if (record.jsonrpc !== "2.0") return false;
  return typeof record.method === "string";
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("ACP writer returned an empty response");
  }

  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    // Fall through to fenced/embedded JSON extraction.
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    try {
      return JSON.parse(fenced[1].trim()) as unknown;
    } catch {
      // Fall through.
    }
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const candidate = trimmed.slice(firstBrace, lastBrace + 1);
    return JSON.parse(candidate) as unknown;
  }

  throw new Error("ACP writer returned invalid JSON");
}

function parseWriterResult(value: unknown): ProposalWriterResult {
  const record = asRecord(value);
  if (!record) {
    throw new Error("ACP writer response must be a JSON object");
  }
  const changesValue = record.changes;
  if (!Array.isArray(changesValue)) {
    throw new Error("ACP writer response must include changes");
  }

  const changes: ProposalWriterChange[] = [];
  for (const rawChange of changesValue) {
    const change = asRecord(rawChange);
    if (!change) {
      throw new Error("ACP writer change must be an object");
    }
    if (typeof change.blockId !== "string" || change.blockId.length === 0) {
      throw new Error("ACP writer change blockId must be a string");
    }
    if (typeof change.text !== "string") {
      throw new Error("ACP writer change text must be a string");
    }
    changes.push({ blockId: change.blockId, text: change.text });
  }

  return { changes };
}

export function buildProposalPrompt(input: ProposalWriterInput): string {
  const selectedIds = input.selectedBlocks.map((block) => block.id);
  const guidanceLines: string[] = [];
  if (input.guidance?.tone) {
    guidanceLines.push(`Tone (steering only, not a hard requirement): ${input.guidance.tone}`);
  }
  if (input.guidance?.guidelines) {
    guidanceLines.push(`Writing guidelines: ${input.guidance.guidelines}`);
  }
  if (input.thinking) {
    guidanceLines.push(`Thinking level (steering only, not a hard requirement): ${input.thinking}`);
  }
  if (input.mode) {
    guidanceLines.push(`Mode (steering only, not a hard requirement): ${input.mode}`);
  }
  return [
    "You are rewriting selected blocks in a blog post. Return JSON only.",
    "",
    "Rules:",
    "- Rewrite only the selected block IDs.",
    "- Do not add, remove, reorder, split, merge, or retype blocks.",
    "- Preserve meaning unless the instruction asks to change it.",
    "- Return JSON only with this exact shape:",
    '{"changes":[{"blockId":"<selected-block-id>","text":"<proposed text>"}]}',
    "- Include one change for every selected block ID.",
    "- Do not include markdown fences or commentary.",
    ...(guidanceLines.length > 0 ? ["", "Guidance:", ...guidanceLines] : []),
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
    JSON.stringify(input.selectedBlocks),
  ].join("\n");
}

type AcpProposalWriterOptions = {
  command?: string;
  args?: string[];
  timeoutMs?: number;
  env?: Record<string, string>;
};

const DEFAULT_OMP_ARGS = [
  "--no-tools",
  "--no-extensions",
  "--no-hooks",
  "--no-skills",
  "--no-lsp",
  "--no-pty",
  "acp",
];

export class AcpProposalWriter implements ProposalWriter {
  readonly #command: string;
  readonly #args: string[];
  readonly #timeoutMs: number;
  readonly #useDefaultOmpConfig: boolean;
  readonly #env: Record<string, string>;

  constructor(options?: AcpProposalWriterOptions) {
    this.#command = options?.command ?? "omp";
    this.#args =
      options?.command !== undefined || options?.args !== undefined
        ? (options.args ?? [])
        : DEFAULT_OMP_ARGS;
    this.#timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.#useDefaultOmpConfig = options?.command === undefined && options?.args === undefined;
    this.#env = options?.env ?? {};
  }

  async generateProposal(input: ProposalWriterInput): Promise<ProposalWriterResult> {
    const tempDir = this.#useDefaultOmpConfig
      ? mkdtempSync(join(tmpdir(), "omp-proposal-writer-"))
      : undefined;
    const configPath = tempDir ? join(tempDir, "writer-config.yml") : undefined;
    if (configPath) {
      writeFileSync(configPath, "# ephemeral OMP proposal writer config\n", "utf8");
    }

    const defaultArgs = configPath
      ? ["--config", configPath, ...DEFAULT_OMP_ARGS]
      : ensureOmpSafetyArgs(this.#command, this.#args);
    const child = spawn(this.#command, defaultArgs, {
      stdio: ["pipe", "pipe", "pipe"],
      shell: false,
      env: buildAcpEnv(process.env, this.#env),
    });

    const pending = new Map<JsonRpcId, PendingRequest>();
    let nextId = 1;
    let stderr = "";
    let settled = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let promptText = "";

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      if (timeout) clearTimeout(timeout);
      for (const request of pending.values()) {
        request.reject(error);
      }
      pending.clear();
      if (!child.killed) {
        child.kill("SIGTERM");
      }
    };

    const succeedCleanup = () => {
      if (timeout) clearTimeout(timeout);
      settled = true;
      if (!child.killed) {
        child.kill("SIGTERM");
      }
    };

    const rejectAll = (error: Error) => {
      for (const request of pending.values()) {
        request.reject(error);
      }
      pending.clear();
      fail(error);
    };

    const send = (message: Record<string, unknown>) => {
      if (!child.stdin || child.stdin.destroyed) {
        throw new Error("ACP writer stdin is unavailable");
      }
      child.stdin.write(`${JSON.stringify(message)}\n`);
    };

    const sendRequest = (method: string, params: unknown): Promise<unknown> => {
      const id = nextId++;
      return new Promise<unknown>((resolvePromise, rejectPromise) => {
        pending.set(id, { resolve: resolvePromise, reject: rejectPromise });
        try {
          send({ jsonrpc: "2.0", id, method, params });
        } catch (error) {
          pending.delete(id);
          rejectPromise(error instanceof Error ? error : new Error(String(error)));
        }
      });
    };

    const sendErrorResponse = (id: JsonRpcId, message: string) => {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message } });
    };

    child.stderr?.setEncoding("utf8");
    child.stderr?.on("data", (chunk: string) => {
      if (stderr.length < 4000) {
        stderr += chunk.slice(0, 4000 - stderr.length);
      }
    });

    const lines = createInterface({ input: child.stdout });
    lines.on("line", (line) => {
      if (settled) return;
      const trimmed = line.trim();
      if (!trimmed) return;

      let message: unknown;
      try {
        message = JSON.parse(trimmed) as unknown;
      } catch {
        return;
      }

      if (isJsonRpcResponse(message)) {
        const pendingRequest = pending.get(message.id);
        if (!pendingRequest) return;
        pending.delete(message.id);
        if ("error" in message) {
          pendingRequest.reject(new Error(message.error.message || "ACP writer request failed"));
        } else {
          pendingRequest.resolve(message.result);
        }
        return;
      }

      if (!isJsonRpcRequest(message)) return;

      // Agent-initiated request (unexpected in a tool-free writer run).
      if (typeof message.id === "number" && typeof message.method === "string") {
        try {
          sendErrorResponse(message.id, `Unsupported ACP method: ${message.method}`);
        } catch {
          // Ignore write errors; process exit will fail the request.
        }
        return;
      }

      // Notification.
      if (message.method === "session/update") {
        const params = asRecord(message.params) as SessionUpdateParams | null;
        const update = params?.update;
        if (
          update?.sessionUpdate === "agent_message_chunk" &&
          update.content?.type === "text" &&
          typeof update.content.text === "string"
        ) {
          promptText += update.content.text;
          if (Buffer.byteLength(promptText, "utf8") > MAX_PROMPT_TEXT_BYTES) {
            rejectAll(new Error("ACP writer response exceeded the size limit"));
          }
        }
      }
    });

    const exitPromise = new Promise<never>((_, rejectPromise) => {
      child.once("error", (error) => {
        rejectPromise(error instanceof Error ? error : new Error(String(error)));
      });
      child.once("close", (code, signal) => {
        if (settled) return;
        const detail = stderr.trim();
        const suffix = detail ? `: ${detail}` : "";
        rejectPromise(
          new Error(
            `ACP writer exited before completing (code=${String(code)}, signal=${String(signal)})${suffix}`,
          ),
        );
      });
    });

    timeout = setTimeout(() => {
      rejectAll(new Error("ACP writer timed out"));
    }, this.#timeoutMs);

    try {
      const run = async (): Promise<ProposalWriterResult> => {
        await sendRequest("initialize", {
          protocolVersion: ACP_PROTOCOL_VERSION,
          clientCapabilities: {},
          clientInfo: { name: "ai-content-writer-proposal", version: "0.1.0" },
        });

        const sessionResult = asRecord(
          await sendRequest("session/new", {
            cwd: process.cwd(),
            mcpServers: [],
            ...(input.model ? { modelId: input.model } : {}),
          }),
        );
        const sessionId = sessionResult?.sessionId;
        if (typeof sessionId !== "string" || sessionId.length === 0) {
          throw new Error("ACP writer did not return a sessionId");
        }

        const promptResult = asRecord(
          await sendRequest("session/prompt", {
            sessionId,
            prompt: [{ type: "text", text: buildProposalPrompt(input) }],
          }),
        );

        const stopReason = promptResult?.stopReason;
        if (stopReason !== "end_turn") {
          throw new Error(`ACP writer stopped unexpectedly: ${String(stopReason)}`);
        }

        return parseWriterResult(extractJsonObject(promptText));
      };

      const result = await Promise.race([run(), exitPromise]);
      succeedCleanup();
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const detail = stderr.trim();
      const wrapped =
        detail && !message.includes(detail)
          ? new Error(`${message}: ${detail}`)
          : error instanceof Error
            ? error
            : new Error(message);
      fail(wrapped);
      throw wrapped;
    } finally {
      try {
        child.stdin?.end();
      } catch {
        // Ignore.
      }
      lines.close();
      if (tempDir) rmSync(tempDir, { recursive: true, force: true });
    }
  }
}

export function createAcpProposalWriter(options?: AcpProposalWriterOptions): ProposalWriter {
  return new AcpProposalWriter(options);
}
