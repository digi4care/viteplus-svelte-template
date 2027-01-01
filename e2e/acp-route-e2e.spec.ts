import { expect, test, type APIRequestContext } from "@playwright/test";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

// Fake ACP peer: answers initialize/session/new, then for session/prompt
// rewrites the first selected block by appending " (rewritten)" and replies
// with a JSON changes payload via session/update notifications.
const PEER_SCRIPT = [
  "process.stdin.setEncoding('utf8');let b='';",
  "process.stdin.on('data',d=>{b+=d;let i;",
  "while((i=b.indexOf('\\n'))>=0){const line=b.slice(0,i);b=b.slice(i+1);let m;",
  "try{m=JSON.parse(line)}catch{continue}",
  "if(m.method==='initialize'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{}})+'\\n')}",
  "else if(m.method==='session/new'){process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{sessionId:'s1'}})+'\\n')}",
  "else if(m.method==='session/prompt'){const prompt=m.params.prompt[0].text;",
  "const marker='Selected blocks to rewrite (current text):';const json=prompt.slice(prompt.indexOf(marker)+marker.length).trim();",
  "const selected=JSON.parse(json);const first=selected[0];",
  "process.stdout.write(JSON.stringify({jsonrpc:'2.0',method:'session/update',params:{sessionId:'s1',update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text:JSON.stringify({changes:[{blockId:first.id,text:first.text+' (rewritten)'}]})}}}})+'\\n');",
  "process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{stopReason:'end_turn'}})+'\\n')}}})",
].join("");

async function seedPeerRoute(request: APIRequestContext): Promise<string> {
  const clientResponse = await request.post("/api/clients", {
    data: { name: `Live peer ${Date.now()}`, note: "", active: true },
  });
  expect(clientResponse.status()).toBe(201);
  const client = (await clientResponse.json()) as { id: string };
  const routeResponse = await request.post("/api/routes", {
    data: {
      clientId: client.id,
      name: `Live route ${Date.now()}`,
      command: process.execPath,
      args: ["-e", PEER_SCRIPT],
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
    data: {
      tone: "",
      guidelines: "",
      routeId: route.id,
      model: "",
      thinking: "",
      mode: "",
    },
  });
  expect(globals.status()).toBe(200);
  return route.id;
}

test.use({ viewport: { width: 1440, height: 1000 } });

test("proposal generation runs through the configured route and accept persists", async ({
  page,
  request,
}) => {
  await seedPeerRoute(request);

  const draftResponse = await request.post("/posts/new", {
    form: { title: `Live ACP ${Date.now()}` },
  });
  expect(draftResponse.status()).toBe(200);
  const draft = (await draftResponse.json()) as { location?: string };
  const postId = Number(draft.location?.match(/\/posts\/([1-9][0-9]*)/)?.[1]);
  expect(postId).toBeGreaterThan(0);
  const saveResponse = await request.post(`/posts/${postId}`, {
    data: {
      version: 5,
      document: {
        version: 5,
        blocks: [{ type: "paragraph", id: "target", segments: [{ text: "Original text" }] }],
      },
    },
  });
  expect(saveResponse.status()).toBe(200);

  await page.goto(`/posts/${postId}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("tab", { name: "Block" }).click();
  await page.getByRole("checkbox", { name: /Select block 1 for AI rewrite/i }).check();
  await page.getByRole("textbox", { name: /^instruction$/i }).fill("Rewrite it");
  await page.getByRole("button", { name: /Rewrite selected blocks/i }).click();

  await expect(page.getByText("Proposal — not applied")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Original text (rewritten)")).toBeVisible({ timeout: 10_000 });

  const acceptResponse = page.waitForResponse(
    (response) => response.url().includes("/proposal/accept") && response.status() === 200,
    { timeout: 15_000 },
  );
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await acceptResponse;

  const database = new DatabaseSync(path.join(process.env.BLOG_DATA_DIR!, "blog.db"));
  const row = database
    .prepare("SELECT document_json FROM post_documents WHERE post_id = ?")
    .get(postId) as { document_json: string } | undefined;
  database.close();
  expect(JSON.parse(row!.document_json).blocks).toEqual([
    { type: "paragraph", id: "target", segments: [{ text: "Original text (rewritten)" }] },
  ]);
});
