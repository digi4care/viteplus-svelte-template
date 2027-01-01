import { expect, type APIRequestContext } from "@playwright/test";

// Fake ACP peer: answers initialize/session/new, then for session/prompt
// rewrites every selected block by appending " (rewritten)" and replies with
// a JSON changes payload via session/update notifications.
const FAKE_PEER_SCRIPT = [
  "process.stdin.setEncoding('utf8');let b='';",
  "process.stdin.on('data',d=>{b+=d;let i;",
  "while((i=b.indexOf('\\n'))>=0){const line=b.slice(0,i);b=b.slice(i+1);let m;",
  "try{m=JSON.parse(line)}catch{continue}",
  "if(m.method==='initialize'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{}})+'\\n')}",
  "else if(m.method==='session/new'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{sessionId:'s1'}})+'\\n')}",
  "else if(m.method==='session/prompt'){const prompt=m.params.prompt[0].text;",
  "const marker='Selected blocks to rewrite (current text):';const json=prompt.slice(prompt.indexOf(marker)+marker.length).trim();",
  "const selected=JSON.parse(json);",
  "const changes=selected.map((block)=>({blockId:block.id,text:block.text+' (rewritten)'}));",
  "process.stdout.write(JSON.stringify({jsonrpc:'2.0',method:'session/update',params:{sessionId:'s1',update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text:JSON.stringify({changes})}}}})+'\\n');",
  "process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{stopReason:'end_turn'}})+'\\n')}}})",
].join("");

export async function seedFakePeerRoute(request: APIRequestContext): Promise<string> {
  const clientResponse = await request.post("/api/clients", {
    data: { name: `Fake peer ${Date.now()}`, note: "", active: true },
  });
  expect(clientResponse.status()).toBe(201);
  const client = (await clientResponse.json()) as { id: string };
  const routeResponse = await request.post("/api/routes", {
    data: {
      clientId: client.id,
      name: `Fake route ${Date.now()}`,
      command: process.execPath,
      args: ["-e", FAKE_PEER_SCRIPT],
      model: "fake-model",
      capability: "",
      active: true,
      isDefault: true,
      env: {},
    },
  });
  expect(routeResponse.status()).toBe(201);
  const route = (await routeResponse.json()) as { id: string };
  const globals = await request.put("/api/ai-settings", {
    data: { tone: "", guidelines: "", routeId: route.id, model: "", thinking: "", mode: "" },
  });
  expect(globals.status()).toBe(200);
  return route.id;
}
