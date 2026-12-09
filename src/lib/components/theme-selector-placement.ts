type PanelPlacement = "above" | "below";

interface ThemePanelTriggerRect {
  top: number;
  bottom: number;
  height: number;
}

interface ThemePanelPlacementResult {
  placement: PanelPlacement;
  maxPanelHeight: string;
}

export function calculateThemePanelPlacement(
  triggerRect: ThemePanelTriggerRect,
  viewportHeight: number,
  gap: number,
  panelHeight: number,
): ThemePanelPlacementResult {
  const availableAbove = Math.max(0, triggerRect.top - gap);
  const availableBelow = Math.max(0, viewportHeight - triggerRect.bottom - gap);
  const preferred =
    triggerRect.top + triggerRect.height / 2 > viewportHeight / 2 ? "above" : "below";
  const preferredSpace = preferred === "above" ? availableAbove : availableBelow;
  const placement =
    preferredSpace >= panelHeight
      ? preferred
      : availableAbove >= availableBelow
        ? "above"
        : "below";

  return {
    placement,
    maxPanelHeight: `${placement === "above" ? availableAbove : availableBelow}px`,
  };
}
