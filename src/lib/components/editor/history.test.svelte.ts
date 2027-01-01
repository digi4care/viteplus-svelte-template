import { describe, expect, it } from "vitest";
import { createHistory } from "./history";
import type { PostBlock } from "#lib/blocks";

function paragraph(id: string, text: string): PostBlock {
  return { type: "paragraph", id, segments: [{ text }] };
}

describe("editor history", () => {
  it("undo restores the previous block state and redo reapplies it", () => {
    const history = createHistory();
    const first = [paragraph("p1", "One")];
    const second = [paragraph("p1", "One"), paragraph("p2", "Two")];
    history.record(first, "insert");
    expect(history.undo(second)).toEqual(first);
    expect(history.redo(first)).toEqual(second);
    expect(history.undo(second)).toEqual(first);
    expect(history.undo(first)).toBeNull();
  });

  it("a new edit clears the redo stack", () => {
    const history = createHistory();
    const first = [paragraph("p1", "One")];
    const second = [paragraph("p1", "Two")];
    const third = [paragraph("p1", "Three")];
    history.record(first, "edit");
    expect(history.undo(second)).toEqual(first);
    history.record(first, "edit");
    expect(history.redo(first)).toBeNull();
    expect(history.undo(third)).toEqual(first);
  });

  it("coalesces rapid records with the same label into one undo step", () => {
    const history = createHistory();
    const original = [paragraph("p1", "O")];
    history.record(original, "text:p1");
    history.record([paragraph("p1", "On")], "text:p1");
    history.record([paragraph("p1", "One")], "text:p1");
    expect(history.undo([paragraph("p1", "One!")])).toEqual(original);
    expect(history.canUndo()).toBe(false);
  });

  it("does not coalesce different labels or after the coalescing window", () => {
    const history = createHistory();
    const first = [paragraph("p1", "One")];
    const second = [paragraph("p1", "Two")];
    history.record(first, "text:p1");
    history.record(second, "delete:p1");
    expect(history.undo([paragraph("p1", "Three")])).toEqual(second);
    expect(history.undo(second)).toEqual(first);
  });

  it("snapshots are deep clones, isolated from later mutation", () => {
    const history = createHistory();
    const first = [paragraph("p1", "One")];
    history.record(first, "edit");
    (first[0] as { segments: Array<{ text: string }> }).segments[0]!.text = "Mutated";
    expect(history.undo([paragraph("p1", "Two")])).toEqual([paragraph("p1", "One")]);
  });

  it("caps the undo stack at the configured capacity", () => {
    const history = createHistory(2);
    history.record([paragraph("p1", "0")], "edit:0");
    history.record([paragraph("p1", "1")], "edit:1");
    history.record([paragraph("p1", "2")], "edit:2");
    expect(history.undo([paragraph("p1", "3")])).toEqual([paragraph("p1", "2")]);
    expect(history.undo([paragraph("p1", "2")])).toEqual([paragraph("p1", "1")]);
    expect(history.undo([paragraph("p1", "1")])).toBeNull();
  });

  it("a coalesced record still clears the redo stack", () => {
    const history = createHistory();
    const first = [paragraph("p1", "One")];
    const second = [paragraph("p1", "Two")];
    history.record(first, "text:p1");
    expect(history.undo(second)).toEqual(first);
    history.record(first, "text:p1");
    expect(history.canRedo()).toBe(false);
  });

  it("reset clears both stacks", () => {
    const history = createHistory();
    history.record([paragraph("p1", "One")], "edit");
    history.undo([paragraph("p1", "Two")]);
    history.reset();
    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(false);
    expect(history.undo([paragraph("p1", "Two")])).toBeNull();
  });
});
