## Objective

Create one concise, human-readable Markdown guide at `docs/goal-based-workflow-guide.md` explaining how a person works with an assistant to develop, review, approve, activate and use goals in OMP.

The guide must explain this workflow in plain English: describe the desired outcome; let the assistant ask only questions that materially affect the goal; review the proposal as the instruction OMP will execute; approve and activate a selected proposal through the root `./GOAL.MD` symlink; and paste the assistant-provided full-goal prompt into OMP only when ready to start. Explain that all proposals remain in `docs/goal-proposals/`, exactly one proposal is active through `./GOAL.MD`, activation is not execution, and `/guided-goal` begins an interview that starts goal mode when completed. Keep evidence plans optional and subordinate to this primary flow.

The guide is limited to this goal-management workflow. It must not introduce an implementation plan, change application behavior, or claim that any goal has been executed or completed.

## Success criteria

C1. `docs/goal-based-workflow-guide.md` exists, is written in English, and explains the human-led decisions and assistant-led process for intake, review, approval, activation and OMP handoff.

C2. The guide states that original proposals remain in `docs/goal-proposals/`, the active `./GOAL.MD` is a symlink to the selected approved proposal, activation requires explicit user approval, and activation alone does not execute the goal.

C3. The guide says the final prompt includes the full approved goal, `/guided-goal` is not a file-path loader, and completing its interview starts goal mode. It includes no instruction to paste only a file path after `/guided-goal` or `/goal set`.

C4. The guide identifies verification as a separate later activity based on observed evidence and does not present an evidence plan, a written goal, or activation as proof that the goal was achieved.

C5. No existing proposal, `./GOAL.MD`, application file, test, configuration, dependency or setting is changed, and no goal mode, application test or build is started.

## Verification

C1: Read the complete guide and inspect that every required workflow step is explained in plain English, with the person deciding the outcome and approvals and the assistant guiding the process. Report the observed sections and their locations.

C2: Inspect the guide for explicit statements about proposal preservation, the active symlink, explicit approval and the distinction between activation and execution. Compare the pre/post type and target of `./GOAL.MD` and the hashes of existing proposals with their pre-run values. Report the actual results.

C3: Inspect the OMP instructions against the full-goal handoff and command semantics stated above. A path-only example, an absent full-goal requirement, or a claim that `/guided-goal` only prepares a goal without starting goal mode fails this criterion. Report the relevant guide passages.

C4: Inspect the guide for the separation between writing, approval, activation, execution and later evidence-based verification. A claim that a proposal, activation or evidence plan proves goal achievement fails this criterion. Report the relevant passages and any contradictory wording.

C5: Compare a pre-run inventory of permitted output and protected files with the final inventory; confirm that only `docs/goal-based-workflow-guide.md` was created or modified, all other named artifacts are unchanged, and the run's action record contains no goal-mode command, application test or build. Report the observed changes and any checks that could not be performed.

Passing these inspections provides scoped evidence for the stated criteria, not proof that the guide will work for every reader or OMP version. For each criterion report `met` only when the specified evidence supports it, `unmet` when observed evidence contradicts it, and `not-verified` when evidence is absent or inconclusive. Do not invent observations or claim unperformed checks passed.

## Boundaries

The sole allowed project write is the new guide at `docs/goal-based-workflow-guide.md`. Read relevant existing goal documentation and `./GOAL.MD` link state read-only. Do not edit existing proposals, change the symlink, modify application code, tests, configuration, dependencies or settings, create scratch files or indexes, run application tests or builds, make network calls, invoke `/goal set` or `/guided-goal`, start goal mode, or perform Git or tracker mutations.

Do not create an evidence plan unless the user separately and explicitly requests one for a named approved goal. Do not treat this guide as authorization to execute any goal.

## Stop conditions

Use at most one complete documentation review and one revision after the first draft. Stop and report any remaining discrepancy rather than continuing beyond that review cycle.

Stop without claiming completion if the guide's required meaning conflicts with existing authoritative goal instructions and the conflict cannot be resolved from available context, if the output path already exists, or if continuing would require a forbidden write or command. Report exactly what was inspected and what remains unresolved.

Complete normally only when C1–C5 are `met` with the specified observed evidence. Report the guide path, the per-criterion evidence, any `not-verified` items, and explicit confirmation that no goal was started. Approval or activation of this goal, and later verification of its result, are separate decisions and are not evidence of goal achievement.
