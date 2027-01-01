import { assert } from "assertcheck";

export type CommandMenuState = {
  open: boolean;
  activeIndex: number;
};

export type CommandMenuKeyResult = {
  state: CommandMenuState;
  action: "none" | "move" | "select" | "close";
};

export function moveCommandMenu(
  state: CommandMenuState,
  key: string,
  itemCount: number,
): CommandMenuKeyResult {
  assert.integer(itemCount, "Command menu item count must be an integer");
  assert.greaterOrEqual(itemCount, 0, "Command menu item count cannot be negative");
  if (!state.open) return { state, action: "none" };
  if (itemCount <= 0) return { state: { open: false, activeIndex: 0 }, action: "close" };
  assert.withinRange(
    state.activeIndex,
    0,
    itemCount - 1,
    "Active command index must address an item",
  );
  if (key === "Escape") return { state: { open: false, activeIndex: 0 }, action: "close" };
  if (key === "Enter") return { state, action: "select" };
  if (key !== "ArrowDown" && key !== "ArrowUp") return { state, action: "none" };

  const delta = key === "ArrowDown" ? 1 : -1;
  const activeIndex = (state.activeIndex + delta + itemCount) % itemCount;
  return { state: { open: true, activeIndex }, action: "move" };
}
