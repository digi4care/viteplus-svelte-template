import { describe, expect, it } from "vitest";
import { buildProposalPrompt, type ProposalWriterInput } from "./proposal-writer";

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
