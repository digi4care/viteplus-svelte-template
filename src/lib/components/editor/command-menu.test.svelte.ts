import { expect, test } from "vite-plus/test";
import { moveCommandMenu } from "#lib/components/editor/command-menu";

test("command menu wraps arrow navigation and selects the active item with Enter", () => {
  const down = moveCommandMenu({ open: true, activeIndex: 2 }, "ArrowDown", 3);
  expect(down).toEqual({ state: { open: true, activeIndex: 0 }, action: "move" });
  expect(moveCommandMenu(down.state, "Enter", 3)).toEqual({ state: down.state, action: "select" });
});

test("command menu closes cleanly when no commands are available and rejects invalid counts", () => {
  expect(moveCommandMenu({ open: true, activeIndex: 0 }, "ArrowDown", 0)).toEqual({
    state: { open: false, activeIndex: 0 },
    action: "close",
  });
  expect(() => moveCommandMenu({ open: true, activeIndex: 0 }, "ArrowDown", -1)).toThrow();
});

test("command menu wraps upward and closes on Escape", () => {
  const up = moveCommandMenu({ open: true, activeIndex: 0 }, "ArrowUp", 3);
  expect(up.state.activeIndex).toBe(2);
  expect(moveCommandMenu(up.state, "Escape", 3)).toEqual({
    state: { open: false, activeIndex: 0 },
    action: "close",
  });
});
