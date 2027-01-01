import { test, expect } from "vite-plus/test";

import { ProposalService, ProposalServiceError } from "./proposal-service";
import type { ProposalWriter } from "./proposal-writer";
import type { PostBlock, PostDocument } from "#lib/server/db";

function doc(version: number, blocks: PostBlock[]): { version: number; document: PostDocument } {
  return { version, document: { version: 5, blocks } };
}

const blocks: PostBlock[] = [
  { type: "paragraph", id: "p1", segments: [{ text: "Original paragraph" }] },
  { type: "heading", id: "h1", level: 2, segments: [{ text: "Heading text" }] },
];

test("proposal generation sends new block kinds to the writer as text", async () => {
  const addedBlocks: PostBlock[] = [
    { type: "quote", id: "q", segments: [{ text: "Quoted words" }] },
    { type: "list", id: "ul", items: [[{ text: "first" }], [{ text: "second" }]] },
    { type: "ordered-list", id: "ol", items: [[{ text: "one" }], [{ text: "two" }]] },
    {
      type: "task-list",
      id: "tasks",
      items: [{ text: [{ text: "checked task" }], checked: true }],
    },
    { type: "code", id: "code", text: "const answer = 42" },
  ];
  const writer: ProposalWriter = {
    async generateProposal(input) {
      expect(input.selectedBlocks.map((block) => block.text)).toEqual([
        "Quoted words",
        "first\nsecond",
        "one\ntwo",
        "checked task",
        "const answer = 42",
      ]);
      return {
        changes: input.selectedBlocks.map((block) => ({ blockId: block.id, text: block.text })),
      };
    },
  };
  const service = new ProposalService({
    writer,
    getDocument: () => doc(4, addedBlocks),
  });

  const result = await service.generateProposal({
    postId: 7,
    version: 4,
    instruction: "Review selected blocks",
    selectedBlockIds: addedBlocks.map((block) => block.id),
  });

  expect(result.changes.map((change) => change.type)).toEqual(
    addedBlocks.map((block) => block.type),
  );
});

test("generation rejects non-editable block types before calling the writer", async () => {
  let writerCalled = false;
  const writer: ProposalWriter = {
    async generateProposal() {
      writerCalled = true;
      return { changes: [] };
    },
  };
  const service = new ProposalService({
    writer,
    getDocument: () =>
      doc(1, [
        { type: "divider", id: "divider" },
        { type: "image", id: "image", alt: "alt", url: "https://example.com/x.png" },
      ]),
  });
  await expect(
    service.generateProposal({
      postId: 7,
      version: 1,
      instruction: "Rewrite",
      selectedBlockIds: ["divider"],
    }),
  ).rejects.toMatchObject({ status: 400 });
  expect(writerCalled).toBe(false);
});

test("generation returns an inert version-bound proposal with only selected changes", async () => {
  const getDocument = () => doc(2, blocks);
  let getDocumentCalls = 0;
  const trackedGetDocument = (postId: number) => {
    getDocumentCalls += 1;
    expect(postId).toBe(7);
    return getDocument();
  };

  const writer: ProposalWriter = {
    async generateProposal(input) {
      expect(input.postId).toBe(7);
      expect(input.instruction).toBe("Make it concise");
      expect(input.selectedBlocks).toEqual([
        { id: "p1", type: "paragraph", text: "Original paragraph" },
      ]);
      expect(input.document).toEqual({
        version: 5,
        blocks: [
          { id: "p1", type: "paragraph", text: "Original paragraph" },
          { id: "h1", type: "heading", text: "Heading text" },
        ],
      });
      return { changes: [{ blockId: "p1", text: "Proposed paragraph" }] };
    },
  };

  const service = new ProposalService({ writer, getDocument: trackedGetDocument });
  const result = await service.generateProposal({
    postId: 7,
    version: 2,
    instruction: "Make it concise",
    selectedBlockIds: ["p1"],
  });

  expect(result.postId).toBe(7);
  expect(result.basedOnVersion).toBe(2);
  expect(result.instruction).toBe("Make it concise");
  expect(result.selectedBlockIds).toEqual(["p1"]);
  expect(result.changes).toEqual([
    {
      blockId: "p1",
      type: "paragraph",
      beforeText: "Original paragraph",
      afterText: "Proposed paragraph",
    },
  ]);
  expect(getDocumentCalls).toBe(1);
});

test("generated proposals are inert until the caller explicitly accepts them", async () => {
  const source = doc(1, [
    { type: "paragraph", id: "p1", segments: [{ text: "Original paragraph" }] },
  ]);
  const writer: ProposalWriter = {
    async generateProposal() {
      return { changes: [{ blockId: "p1", text: "Suggested paragraph" }] };
    },
  };
  const service = new ProposalService({ writer, getDocument: () => source });

  const proposal = await service.generateProposal({
    postId: 7,
    version: 1,
    instruction: "Make concise",
    selectedBlockIds: ["p1"],
  });

  expect(proposal.changes[0]?.afterText).toBe("Suggested paragraph");
  expect(source.document.blocks).toEqual([
    { type: "paragraph", id: "p1", segments: [{ text: "Original paragraph" }] },
  ]);
});

test("stale version rejects with 409", async () => {
  const writer: ProposalWriter = {
    async generateProposal() {
      throw new Error("should not be called");
    },
  };
  const service = new ProposalService({
    writer,
    getDocument: () => doc(3, blocks),
  });

  await expect(
    service.generateProposal({
      postId: 1,
      version: 2,
      instruction: "x",
      selectedBlockIds: ["p1"],
    }),
  ).rejects.toMatchObject({ status: 409 });
});

test("missing document rejects with 404", async () => {
  const writer: ProposalWriter = {
    async generateProposal() {
      return { changes: [] };
    },
  };
  const service = new ProposalService({ writer, getDocument: () => null });
  await expect(
    service.generateProposal({ postId: 1, version: 1, instruction: "x", selectedBlockIds: ["p1"] }),
  ).rejects.toMatchObject({ status: 404 });
});

test("selected block not found rejects with 400", async () => {
  const writer: ProposalWriter = {
    async generateProposal() {
      return { changes: [] };
    },
  };
  const service = new ProposalService({ writer, getDocument: () => doc(1, blocks) });
  await expect(
    service.generateProposal({
      postId: 1,
      version: 1,
      instruction: "x",
      selectedBlockIds: ["missing"],
    }),
  ).rejects.toMatchObject({ status: 400 });
});

test("writer output changing a non-selected block rejects with 502", async () => {
  const writer: ProposalWriter = {
    async generateProposal() {
      return { changes: [{ blockId: "h1", text: "changed heading" }] };
    },
  };
  const service = new ProposalService({
    writer,
    getDocument: () => doc(1, blocks),
  });
  await expect(
    service.generateProposal({ postId: 1, version: 1, instruction: "x", selectedBlockIds: ["p1"] }),
  ).rejects.toMatchObject({ status: 502 });
});

test("writer output omitting a selected block rejects with 502", async () => {
  const writer: ProposalWriter = {
    async generateProposal() {
      return { changes: [] };
    },
  };
  const service = new ProposalService({
    writer,
    getDocument: () => doc(1, blocks),
  });
  await expect(
    service.generateProposal({ postId: 1, version: 1, instruction: "x", selectedBlockIds: ["p1"] }),
  ).rejects.toMatchObject({ status: 502 });
});

test("writer output duplicate change rejects with 502", async () => {
  const writer: ProposalWriter = {
    async generateProposal() {
      return {
        changes: [
          { blockId: "p1", text: "a" },
          { blockId: "p1", text: "b" },
        ],
      };
    },
  };
  const service = new ProposalService({
    writer,
    getDocument: () => doc(1, blocks),
  });
  await expect(
    service.generateProposal({ postId: 1, version: 1, instruction: "x", selectedBlockIds: ["p1"] }),
  ).rejects.toMatchObject({ status: 502 });
});

test("writer throwing rejects with 502", async () => {
  const writer: ProposalWriter = {
    async generateProposal() {
      throw new Error("boom");
    },
  };
  const service = new ProposalService({
    writer,
    getDocument: () => doc(1, blocks),
  });
  await expect(
    service.generateProposal({ postId: 1, version: 1, instruction: "x", selectedBlockIds: ["p1"] }),
  ).rejects.toMatchObject({ status: 502, message: "Proposal generation failed" });
});

test("input validation rejects invalid fields with 400", async () => {
  const writer: ProposalWriter = {
    async generateProposal() {
      return { changes: [] };
    },
  };
  const service = new ProposalService({ writer, getDocument: () => doc(1, blocks) });

  await expect(
    service.generateProposal({ postId: 1, version: 0, instruction: "x", selectedBlockIds: ["p1"] }),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    service.generateProposal({
      postId: 1,
      version: 1,
      instruction: "   ",
      selectedBlockIds: ["p1"],
    }),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    service.generateProposal({ postId: 1, version: 1, instruction: "x", selectedBlockIds: [] }),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    service.generateProposal({
      postId: 1,
      version: 1,
      instruction: "x",
      selectedBlockIds: ["p1", "p1"],
    }),
  ).rejects.toMatchObject({ status: 400 });
});
test("writer failure raw stderr is redacted to a generic 502", async () => {
  const sentinel = "SECRET_STDERR_SENTINEL";
  const writer: ProposalWriter = {
    async generateProposal() {
      throw new Error(`writer exploded: ${sentinel}`);
    },
  };
  const service = new ProposalService({
    writer,
    getDocument: () => doc(1, blocks),
  });

  let caught: unknown;
  try {
    await service.generateProposal({
      postId: 1,
      version: 1,
      instruction: "x",
      selectedBlockIds: ["p1"],
    });
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(ProposalServiceError);
  if (!(caught instanceof ProposalServiceError)) throw new Error("expected ProposalServiceError");
  expect(caught.status).toBe(502);
  expect(caught.message).toBe("Proposal generation failed");
  expect(caught.message).not.toContain(sentinel);
  expect(caught.cause instanceof Error ? caught.cause.message : "").toContain(sentinel);

  // An existing validation failure remains a 4xx at the same seam.
  await expect(
    service.generateProposal({
      postId: 1,
      version: 0,
      instruction: "x",
      selectedBlockIds: ["p1"],
    }),
  ).rejects.toMatchObject({ status: 400 });
});

test("scoped generation sends only the selected passage text to the writer", async () => {
  const writer: ProposalWriter = {
    async generateProposal(input) {
      expect(input.selectedBlocks).toEqual([{ id: "p1", type: "paragraph", text: "Original" }]);
      return { changes: [{ blockId: "p1", text: "Revised" }] };
    },
  };
  const service = new ProposalService({ writer, getDocument: () => doc(1, blocks) });
  const result = await service.generateProposal({
    postId: 7,
    version: 1,
    instruction: "Tighten",
    scope: [{ blockId: "p1", start: 0, end: 8 }],
  });
  expect(result.selectedBlockIds).toEqual(["p1"]);
  expect(result.scope).toEqual([{ blockId: "p1", start: 0, end: 8 }]);
  expect(result.changes).toEqual([
    { blockId: "p1", type: "paragraph", beforeText: "Original", afterText: "Revised" },
  ]);
});

test("scoped generation rejects short, duplicate and non-passage ranges", async () => {
  const writer: ProposalWriter = {
    async generateProposal() {
      throw new Error("writer must not run");
    },
  };
  const service = new ProposalService({ writer, getDocument: () => doc(1, blocks) });
  await expect(
    service.generateProposal({
      postId: 7,
      version: 1,
      instruction: "Tighten",
      scope: [{ blockId: "p1", start: 0, end: 2 }],
    }),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    service.generateProposal({
      postId: 7,
      version: 1,
      instruction: "Tighten",
      scope: [
        { blockId: "p1", start: 0, end: 8 },
        { blockId: "p1", start: 9, end: 17 },
      ],
    }),
  ).rejects.toMatchObject({ status: 400 });
});

test("generation passes guidance through to the writer", async () => {
  const writer: ProposalWriter = {
    async generateProposal(input) {
      expect(input.guidance).toEqual({ tone: "warm", guidelines: "Use plain language" });
      return { changes: [{ blockId: "p1", text: "Revised paragraph" }] };
    },
  };
  const service = new ProposalService({ writer, getDocument: () => doc(1, blocks) });
  await service.generateProposal({
    postId: 7,
    version: 1,
    instruction: "Tighten",
    selectedBlockIds: ["p1"],
    guidance: { tone: " warm ", guidelines: "Use plain language" },
  });
});
