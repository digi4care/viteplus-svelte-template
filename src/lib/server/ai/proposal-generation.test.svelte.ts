import { describe, expect, test } from "vite-plus/test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createDraft,
  getPostDocument,
  saveAiClient,
  saveAiRoute,
  savePostAiSettings,
  savePostDocument,
} from "#lib/server/db";
import { generateProposalForPost } from "./proposal-generation";

const PEER_SCRIPT = [
  "process.stdin.setEncoding('utf8');let b='';",
  "process.stdin.on('data',d=>{b+=d;let i;",
  "while((i=b.indexOf('\\n'))>=0){const line=b.slice(0,i);b=b.slice(i+1);let m;",
  "try{m=JSON.parse(line)}catch{continue}",
  "if(m.method==='initialize'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{}})+'\\n')}",
  "else if(m.method==='session/new'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{sessionId:'s1'}})+'\\n')}",
  "else if(m.method==='session/prompt'){const prompt=m.params.prompt[0].text;",
  "if(process.env.FAKE_PROMPT_PATH) require('node:fs').writeFileSync(process.env.FAKE_PROMPT_PATH, prompt);",
  "process.stdout.write(JSON.stringify({jsonrpc:'2.0',method:'session/update',params:{sessionId:'s1',update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text:JSON.stringify({changes:[{blockId:'target',text:'from-'+process.env.FAKE_MARKER}]})}}}})+'\\n');",
  "process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{stopReason:'end_turn'}})+'\\n')}}})",
].join("");

function setupPost() {
  const dataDir = mkdtempSync(join(tmpdir(), "draftroom-proposal-generation-"));
  process.env.BLOG_DATA_DIR = dataDir;
  const postId = createDraft("Proposal generation integration");
  const current = getPostDocument(postId);
  if (!current) throw new Error("Integration post document was not created");
  const saved = savePostDocument(postId, current.version, {
    version: 5,
    blocks: [{ type: "paragraph", id: "target", segments: [{ text: "Original text" }] }],
  });
  if (!saved) throw new Error("Integration post document could not be saved");
  const client = saveAiClient({ name: "Fake peer", note: "Test ACP peer", active: true });
  const promptPath = join(dataDir, "prompt.txt");
  saveAiRoute({
    clientId: client.id,
    name: "Fake route",
    command: process.execPath,
    args: ["-e", PEER_SCRIPT],
    model: "",
    capability: "",
    active: true,
    isDefault: true,
    env: { FAKE_MARKER: "route-env-ok", FAKE_PROMPT_PATH: promptPath },
  });
  return { postId, version: saved.version, promptPath };
}

describe("generateProposalForPost", () => {
  test("spawns the configured route with its env and returns its proposal", async () => {
    const { postId, version } = setupPost();
    const result = await generateProposalForPost(postId, {
      version,
      instruction: "Tighten",
      selectedBlockIds: ["target"],
    });
    expect(result.changes).toEqual([
      {
        blockId: "target",
        type: "paragraph",
        beforeText: "Original text",
        afterText: "from-route-env-ok",
      },
    ]);
  });

  test("tone reaches the prompt only when the tone override is on", async () => {
    const { postId, version, promptPath } = setupPost();
    savePostAiSettings(postId, {
      override: false,
      routeId: null,
      model: "",
      thinking: "",
      mode: "",
      toneOverride: true,
      tone: "warm and precise",
      guidelines: "Use plain language",
    });
    await generateProposalForPost(postId, {
      version,
      instruction: "Tighten",
      selectedBlockIds: ["target"],
    });
    expect(readFileSync(promptPath, "utf8")).toContain("warm and precise");

    savePostAiSettings(postId, {
      override: false,
      routeId: null,
      model: "",
      thinking: "",
      mode: "",
      toneOverride: false,
      tone: "warm and precise",
      guidelines: "Use plain language",
    });
    await generateProposalForPost(postId, {
      version,
      instruction: "Tighten",
      selectedBlockIds: ["target"],
    });
    expect(readFileSync(promptPath, "utf8")).not.toContain("warm and precise");
  });

  test("forwards effective thinking and mode into the prompt as steering", async () => {
    const { postId, version, promptPath } = setupPost();
    savePostAiSettings(postId, {
      override: true,
      routeId: null,
      model: "fake-model",
      thinking: "high",
      mode: "tighten",
      toneOverride: false,
      tone: "",
      guidelines: "",
    });
    const result = await generateProposalForPost(postId, {
      version,
      instruction: "Tighten",
      selectedBlockIds: ["target"],
    });
    expect(result.changes).toEqual([
      expect.objectContaining({ blockId: "target", afterText: "from-route-env-ok" }),
    ]);
    const prompt = readFileSync(promptPath, "utf8");
    expect(prompt).toContain("Thinking level (steering only, not a hard requirement): high");
    expect(prompt).toContain("Mode (steering only, not a hard requirement): tighten");
  });
});
