/*
This oracle owns calculateThemePanelPlacement's side selection and reported
maximum panel height. It checks the preferred-side midpoint, inclusive fit,
fallback tie, and chosen-side height rules approved for the theme selector.

  center ≤ viewportHeight / 2 // → prefer below
  center > viewportHeight / 2 // → prefer above
  preferredSpace ≥ panelHeight // → choose preferred, including exact fit
  preferredSpace < panelHeight // → choose more space; ties choose above
  chosen side // → maxPanelHeight is its available space in px

The model below computes those decisions from geometry alone; the driver calls
the owned helper and reports only its public result. Generated rectangles are
valid and in-viewport; browser measurement and rendered menu behavior are not
owned by this oracle.
*/
import fc from "fast-check";
import {
  configureOracles,
  differs,
  oracleProperty,
  pass,
  type Observation,
} from "@tanstack/oracles";

import { calculateThemePanelPlacement } from "./theme-selector-placement";

type PlacementSide = "above" | "below";

type PlacementInput = {
  triggerRect: { top: number; bottom: number; height: number };
  viewportHeight: number;
  gap: number;
  panelHeight: number;
};

function isPlacementInput(input: unknown): input is PlacementInput {
  if (
    typeof input !== "object" ||
    input === null ||
    !("triggerRect" in input) ||
    !("viewportHeight" in input) ||
    !("gap" in input) ||
    !("panelHeight" in input)
  ) {
    return false;
  }

  const { triggerRect } = input;
  return (
    typeof input.viewportHeight === "number" &&
    typeof input.gap === "number" &&
    typeof input.panelHeight === "number" &&
    typeof triggerRect === "object" &&
    triggerRect !== null &&
    "top" in triggerRect &&
    typeof triggerRect.top === "number" &&
    "bottom" in triggerRect &&
    typeof triggerRect.bottom === "number" &&
    "height" in triggerRect &&
    typeof triggerRect.height === "number"
  );
}

type PlacementModel = {
  preferred: PlacementSide;
  preferredSpace: number;
  availableAbove: number;
  availableBelow: number;
  placement: PlacementSide;
  maxPanelHeight: string;
};

const preferenceLaw =
  "The preferred side is below when trigger center ≤ viewportHeight / 2, and above when the center is greater.";
const fitLaw =
  "Choose the preferred side when its available space is at least panelHeight, including exact fit.";
const fallbackLaw =
  "If preferred space is smaller than panelHeight, choose the side with more available space; ties choose above.";
const heightLaw = "maxPanelHeight equals the chosen side’s available space in px.";
const authority = "User-approved placement laws in the Oracle pilot briefing, 2026-12-09.";
const limits =
  "This oracle checks the helper's numeric placement result for valid, in-viewport trigger rectangles; it does not verify DOM measurement or rendered menu behavior.";

configureOracles({ envPrefix: "THEME_PANEL_ORACLE" });

function independentModel(input: PlacementInput): PlacementModel {
  const availableAbove = Math.max(0, input.triggerRect.top - input.gap);
  const availableBelow = Math.max(0, input.viewportHeight - input.triggerRect.bottom - input.gap);
  const center = input.triggerRect.top + input.triggerRect.height / 2;
  const preferred: PlacementSide = center <= input.viewportHeight / 2 ? "below" : "above";
  const preferredSpace = preferred === "above" ? availableAbove : availableBelow;
  const placement: PlacementSide =
    preferredSpace >= input.panelHeight
      ? preferred
      : availableAbove >= availableBelow
        ? "above"
        : "below";

  return {
    preferred,
    preferredSpace,
    availableAbove,
    availableBelow,
    placement,
    maxPanelHeight: `${placement === "above" ? availableAbove : availableBelow}px`,
  };
}

function inputForSpaces(
  above: number,
  below: number,
  panelHeight: number,
  gap = 5,
  triggerHeight = 10,
): PlacementInput {
  const top = above + gap;
  const bottom = top + triggerHeight;
  return {
    triggerRect: { top, bottom, height: triggerHeight },
    viewportHeight: bottom + gap + below,
    gap,
    panelHeight,
  };
}

const placementInputArbitrary = fc
  .record({
    above: fc.integer({ min: 0, max: 500 }),
    below: fc.integer({ min: 0, max: 500 }),
    gap: fc.integer({ min: 0, max: 24 }),
    triggerHeight: fc.integer({ min: 1, max: 64 }),
    panelHeight: fc.integer({ min: 0, max: 1_100 }),
  })
  .map(
    ({ above, below, gap, triggerHeight, panelHeight }) => {
      const top = above + gap;
      const bottom = top + triggerHeight;
      return {
        triggerRect: { top, bottom, height: triggerHeight },
        viewportHeight: bottom + gap + below,
        gap,
        panelHeight,
      };
    },
    (input: unknown) => {
      if (!isPlacementInput(input)) {
        throw new TypeError("Expected a mapped placement input");
      }

      return {
        above: input.triggerRect.top - input.gap,
        below: input.viewportHeight - input.triggerRect.bottom - input.gap,
        gap: input.gap,
        triggerHeight: input.triggerRect.height,
        panelHeight: input.panelHeight,
      };
    },
  );

const histories = {
  arbitrary: placementInputArbitrary,
  runs: 50,
  fixedSeeds: [20261209],
  fixed: [
    {
      name: "midpoint prefers below",
      history: inputForSpaces(40, 40, 20),
    },
    {
      name: "midpoint exact fit",
      history: inputForSpaces(40, 40, 40),
    },
    {
      name: "equal-space fallback chooses above",
      history: inputForSpaces(40, 40, 41),
    },
    {
      name: "above preferred",
      history: inputForSpaces(45, 35, 20),
    },
    {
      name: "below preferred",
      history: inputForSpaces(35, 45, 20),
    },
    {
      name: "above fallback with more space",
      history: inputForSpaces(45, 35, 46),
    },
    {
      name: "below fallback with more space",
      history: inputForSpaces(35, 45, 46),
    },
  ],
};

function observeResult(
  result: unknown,
  observe: (checkpoint: string, value: unknown) => void,
): void {
  if (
    typeof result !== "object" ||
    result === null ||
    !("placement" in result) ||
    !("maxPanelHeight" in result)
  ) {
    const invalidResult = { kind: "invalid-result" };
    observe("placement", invalidResult);
    observe("maxPanelHeight", invalidResult);
    return;
  }

  observe("placement", result.placement);
  observe("maxPanelHeight", result.maxPanelHeight);
}

function drive(input: PlacementInput, observe: (checkpoint: string, value: unknown) => void): void {
  let result: unknown;

  try {
    result = calculateThemePanelPlacement(
      input.triggerRect,
      input.viewportHeight,
      input.gap,
      input.panelHeight,
    );
  } catch (error) {
    const thrown = {
      kind: "threw",
      error: error instanceof Error ? `${error.name}: ${error.message}` : typeof error,
    };
    observe("placement", thrown);
    observe("maxPanelHeight", thrown);
    return;
  }

  observeResult(result, observe);
}

function observedValue(observations: ReadonlyArray<Observation>, checkpoint: string): unknown {
  return observations.find((observation) => observation.checkpoint === checkpoint)?.value;
}

function comparePlacement(
  observations: ReadonlyArray<Observation>,
  expected: PlacementSide,
  law: string,
) {
  return differs("placement", law, observedValue(observations, "placement"), expected) ?? pass;
}

function flipPlacement(observations: ReadonlyArray<Observation>) {
  return observations.map((observation) =>
    observation.checkpoint === "placement"
      ? {
          ...observation,
          value: observation.value === "above" ? "below" : "above",
        }
      : observation,
  );
}

oracleProperty({
  id: "theme-panel-placement/preferred-side",
  law: { statement: preferenceLaw, authority, limits },
  owns: ["src/lib/components/theme-selector-placement.ts#calculateThemePanelPlacement"],
  histories,
  model: independentModel,
  driver: drive,
  check: (input, observations, expected) => {
    if (expected.preferredSpace < input.panelHeight) return pass;
    return comparePlacement(observations, expected.preferred, preferenceLaw);
  },
  calibrations: [
    {
      name: "rejects the wrong preferred side at midpoint",
      law: preferenceLaw,
      history: { fixed: "midpoint prefers below" },
      corrupt: (observations) => flipPlacement(observations),
    },
  ],
});

oracleProperty({
  id: "theme-panel-placement/inclusive-fit",
  law: { statement: fitLaw, authority, limits },
  owns: ["src/lib/components/theme-selector-placement.ts#calculateThemePanelPlacement"],
  histories,
  model: independentModel,
  driver: drive,
  check: (input, observations, expected) => {
    if (expected.preferredSpace !== input.panelHeight) return pass;
    return comparePlacement(observations, expected.preferred, fitLaw);
  },
  calibrations: [
    {
      name: "rejects the wrong side on exact fit",
      law: fitLaw,
      history: { fixed: "midpoint exact fit" },
      corrupt: (observations) => flipPlacement(observations),
    },
  ],
});

oracleProperty({
  id: "theme-panel-placement/fallback-tie",
  law: { statement: fallbackLaw, authority, limits },
  owns: ["src/lib/components/theme-selector-placement.ts#calculateThemePanelPlacement"],
  histories,
  model: independentModel,
  driver: drive,
  check: (input, observations, expected) => {
    if (expected.preferredSpace >= input.panelHeight) return pass;
    return comparePlacement(observations, expected.placement, fallbackLaw);
  },
  calibrations: [
    {
      name: "rejects the wrong side on equal-space fallback",
      law: fallbackLaw,
      history: { fixed: "equal-space fallback chooses above" },
      corrupt: (observations) => flipPlacement(observations),
    },
  ],
});

oracleProperty({
  id: "theme-panel-placement/chosen-side-height",
  law: { statement: heightLaw, authority, limits },
  owns: ["src/lib/components/theme-selector-placement.ts#calculateThemePanelPlacement"],
  histories,
  model: independentModel,
  driver: drive,
  check: (_input, observations, expected) =>
    differs(
      "maxPanelHeight",
      heightLaw,
      observedValue(observations, "maxPanelHeight"),
      expected.maxPanelHeight,
    ) ?? pass,
  calibrations: [
    {
      name: "rejects a height from the wrong available space",
      law: heightLaw,
      history: { fixed: "above preferred" },
      corrupt: (observations) =>
        observations.map((observation) =>
          observation.checkpoint === "maxPanelHeight"
            ? { ...observation, value: "0px" }
            : observation,
        ),
    },
  ],
});
