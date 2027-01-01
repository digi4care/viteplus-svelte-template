import { describe, expect, it } from "vitest";
import {
  AcpProposalWriter,
  buildProposalPrompt,
  type ProposalWriterInput,
} from "./proposal-writer";

const baseInput: ProposalWriterInput = {
  postId: 7,
  instruction: "Make it concise",
  selectedBlocks: [{ id: "p1", type: "paragraph", text: "Original paragraph" }],
  document: {
    version: 5,
    blocks: [{ id: "p1", type: "paragraph", text: "Original paragraph" }],
  },
};

describe("buildProposalPrompt", () => {
  it("omits guidance when none is supplied", () => {
    const prompt = buildProposalPrompt(baseInput);
    expect(prompt).not.toContain("Guidance:");
    expect(prompt).toContain("Make it concise");
  });

  it("includes tone and guidelines as steering guidance when supplied", () => {
    const prompt = buildProposalPrompt({
      ...baseInput,
      guidance: { tone: "warm", guidelines: "Use plain language" },
    });
    expect(prompt).toContain("Guidance:");
    expect(prompt).toContain("Tone (steering only, not a hard requirement): warm");
    expect(prompt).toContain("Writing guidelines: Use plain language");
  });
});

describe("buildProposalPrompt selection steering", () => {
  it("includes thinking and mode as steering guidance", () => {
    const prompt = buildProposalPrompt({ ...baseInput, thinking: "high", mode: "tighten" });
    expect(prompt).toContain("Thinking level (steering only, not a hard requirement): high");
    expect(prompt).toContain("Mode (steering only, not a hard requirement): tighten");
  });
});

const PEER_SCRIPT = [
  "process.stdin.setEncoding('utf8');let b='';",
  "process.stdin.on('data',d=>{b+=d;let i;",
  "while((i=b.indexOf('\\n'))>=0){const line=b.slice(0,i);b=b.slice(i+1);let m;",
  "try{m=JSON.parse(line)}catch{continue}",
  "if(m.method==='initialize'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{}})+'\\n')}",
  "else if(m.method==='session/new'){if(m.params.modelId!=='fake-model'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,error:{code:-32602,message:'modelId missing'}})+'\\n');continue}process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{sessionId:'s1'}})+'\\n')}",
  "else if(m.method==='session/prompt'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',method:'session/update',params:{sessionId:'s1',update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text:JSON.stringify({changes:[{blockId:'p1',text:'Rewritten'}]})}}}})+'\\n');process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{stopReason:'end_turn'}})+'\\n')}}})",
].join("");

describe("AcpProposalWriter model wiring", () => {
  it("sends the configured model as modelId in session/new", async () => {
    const writer = new AcpProposalWriter({
      command: process.execPath,
      args: ["-e", PEER_SCRIPT],
      timeoutMs: 5_000,
    });
    await expect(writer.generateProposal({ ...baseInput, model: "fake-model" })).resolves.toEqual({
      changes: [{ blockId: "p1", text: "Rewritten" }],
    });
  });

  it("rejects a response larger than the prompt-text cap", async () => {
    const floodScript =
      "process.stdin.setEncoding('utf8');let b='';process.stdin.on('data',d=>{b+=d;let i;while((i=b.indexOf('\\n'))>=0){const line=b.slice(0,i);b=b.slice(i+1);let m;try{m=JSON.parse(line)}catch{continue}if(m.method==='initialize'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{}})+'\\n')}else if(m.method==='session/new'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{sessionId:'s1'}})+'\\n')}else if(m.method==='session/prompt'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',method:'session/update',params:{sessionId:'s1',update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text:'x'.repeat(1_100_000)}}}})+'\\n')}}})";
    const writer = new AcpProposalWriter({
      command: process.execPath,
      args: ["-e", floodScript],
      timeoutMs: 5_000,
    });
    await expect(writer.generateProposal(baseInput)).rejects.toThrow(
      "ACP writer response exceeded the size limit",
    );
  });
});
