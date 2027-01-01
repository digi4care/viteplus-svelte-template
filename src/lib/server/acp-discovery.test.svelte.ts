import { expect, test } from "vite-plus/test";
import { discoverRoute } from "#lib/server/acp-discovery";
import type { AiRoute } from "#lib/server/db";

const route = {
  id: "route-1",
  clientId: "client-1",
  name: "Test route",
  command: process.execPath,
  args: [
    "-e",
    "process.stdin.setEncoding('utf8');let b='';process.stdin.on('data',d=>{b+=d;for(let i=b.indexOf('\\n');i>=0;i=b.indexOf('\\n')){const m=JSON.parse(b.slice(0,i));b=b.slice(i+1);const result=m.method==='session/new'?{models:{availableModels:[{modelId:'model-a'}],thinkingLevels:['balanced']}}:{};process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result})+'\\n')}})",
  ],
  model: "",
  capability: "",
  active: true,
  isDefault: false,
  env: {},
} satisfies AiRoute;

test("ACP discovery performs initialize and session/new and returns advertised capabilities", async () => {
  await expect(discoverRoute(route)).resolves.toEqual({
    status: "verified",
    models: ["model-a"],
    thinking: ["balanced"],
  });
});

test("ACP discovery marks a peer that floods stdout unverified", async () => {
  const flooding = {
    ...route,
    args: ["-e", "process.stdout.write('x'.repeat(2_000_000));setInterval(()=>{},1000)"],
  };
  await expect(discoverRoute(flooding)).resolves.toMatchObject({
    status: "unverified",
    message: "Peer output exceeded the size limit.",
  });
});

test("ACP discovery marks inactive routes unverified without starting a peer", async () => {
  await expect(discoverRoute({ ...route, active: false })).resolves.toEqual({
    status: "unverified",
    message: "Route is inactive.",
  });
});
