import { describe, expect, it } from "vitest";
import { consumeProposal, storeProposal, type StoredProposal } from "./proposal-store";

function proposal(overrides: Partial<StoredProposal> = {}): StoredProposal {
  return {
    postId: 7,
    basedOnVersion: 3,
    selectedBlockIds: ["p1"],
    changes: [{ blockId: "p1", type: "paragraph", beforeText: "Before", afterText: "After" }],
    ...overrides,
  };
}

describe("proposal store", () => {
  it("returns a stored proposal exactly once", () => {
    const id = storeProposal(proposal(), 60_000);
    expect(consumeProposal(id)).toEqual(proposal());
    expect(consumeProposal(id)).toBeNull();
  });

  it("rejects unknown ids and expired proposals", () => {
    expect(consumeProposal("missing")).toBeNull();
    const id = storeProposal(proposal(), -1);
    expect(consumeProposal(id)).toBeNull();
  });

  it("does not consume a proposal for the wrong post", () => {
    const id = storeProposal(proposal(), 60_000);
    expect(consumeProposal(id, 8)).toBeNull();
    expect(consumeProposal(id, 7)).not.toBeNull();
  });
});
