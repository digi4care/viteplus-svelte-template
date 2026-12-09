# Oracle check report

Run 48a1c34deadf. Inputs: 1 source files, 1 oracle files, 0 ordinary test files, 0 authored mutants, seed 20261209, pool threads.

10 mutants (0 authored). 9 killed by a law on a reproducible route, 0 crashed production, **1 gap**.

## Baseline

```text
oracle-gaps: baseline pass src/lib/components/theme-selector-placement.oracle.test.ts: 80 tests
oracle-gaps: baseline all 1 oracle file pass
```

## How to use this report

A gap is evidence that the oracle cannot see some difference in production. It does not say which model rule to add. For each gap:

1. State the law it reveals: one that is missing, misstated, or not enforced. Several gaps often reveal one law.
2. Name the law's authority: a contract document and section, or a maintainer decision.
3. Re-plan the oracle around that law: its grammar or domain, model, observations, or comparison. Do not patch the line, except dead code, whose gap says to remove the code.
4. Run the check again.

Rerun one mutant with `--only <id>`.

## Gaps

### fn calculateThemePanelPlacement (src/lib/components/theme-selector-placement.ts)

- **extra-work**, line 24: `===` → `!==`
  - Key: `src/lib/components/theme-selector-placement.ts#calculateThemePanelPlacement:binary-swap:const preferredSpace = preferred === "above" ? availableAbove : availableBelow ;`; rerun: `--only lib/components/theme-selector-placement.ts:M4`
  - Declare `work: { ratio: 1.01 }` on the `oracleProperty` that registers `theme-panel-placement/preferred-side > fixed seed 20261209: generated`, so that its work bound rejects this mutant: there it changed no observation, and its work rose from 480 to 489 site evaluations (1.019× the unmodified run's).
  - Owners: ./src/lib/components/theme-selector-placement.oracle.test.ts

## First law to reject, by law

Each count credits only the first law that rejected a history: a later law on the same history is not checked. To test a law with no count, add a history that varies the input the law judges, and run the check again.

| Law                                                                                                           | Mutants it rejected first |
| ------------------------------------------------------------------------------------------------------------- | ------------------------- |
| The preferred side is below when trigger center ≤ viewportHeight / 2, and above when the center is greater.   | 6                         |
| If preferred space is smaller than panelHeight, choose the side with more available space; ties choose above. | 2                         |
| maxPanelHeight equals the chosen side’s available space in px.                                                | 1                         |
