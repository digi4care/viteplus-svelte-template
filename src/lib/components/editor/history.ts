import { assert } from "assertcheck";
import type { PostBlock } from "#lib/blocks";

const DEFAULT_CAPACITY = 100;
const COALESCING_MS = 1000;

type HistoryEntry = {
  label: string;
  blocks: PostBlock[];
  recordedAt: number;
};

type EditorHistory = {
  record: (blocks: PostBlock[], label: string) => void;
  undo: (current: PostBlock[]) => PostBlock[] | null;
  redo: (current: PostBlock[]) => PostBlock[] | null;
  canUndo: () => boolean;
  canRedo: () => boolean;
  reset: () => void;
};

function cloneBlocks(blocks: PostBlock[]): PostBlock[] {
  assert.array(blocks, "History blocks must be an array");
  return JSON.parse(JSON.stringify(blocks)) as PostBlock[];
}

export function createHistory(capacity: number = DEFAULT_CAPACITY): EditorHistory {
  assert.integer(capacity, "History capacity must be an integer");
  assert.greaterOrEqual(capacity, 1, "History capacity must be at least 1");
  const undoStack: HistoryEntry[] = [];
  const redoStack: HistoryEntry[] = [];

  return {
    record(blocks, label) {
      assert.array(blocks, "Recorded blocks must be an array");
      assert.notEmpty(label, "History entry label must not be empty");
      const last = undoStack.at(-1);
      if (last && last.label === label && Date.now() - last.recordedAt <= COALESCING_MS) {
        return;
      }
      undoStack.push({ label, blocks: cloneBlocks(blocks), recordedAt: Date.now() });
      while (undoStack.length > capacity) {
        undoStack.shift();
      }
      redoStack.length = 0;
    },

    undo(current) {
      const entry = undoStack.pop();
      if (!entry) return null;
      redoStack.push({ label: entry.label, blocks: cloneBlocks(current), recordedAt: Date.now() });
      return cloneBlocks(entry.blocks);
    },

    redo(current) {
      const entry = redoStack.pop();
      if (!entry) return null;
      undoStack.push({ label: entry.label, blocks: cloneBlocks(current), recordedAt: Date.now() });
      return cloneBlocks(entry.blocks);
    },

    canUndo() {
      return undoStack.length > 0;
    },

    canRedo() {
      return redoStack.length > 0;
    },

    reset() {
      undoStack.length = 0;
      redoStack.length = 0;
    },
  };
}
