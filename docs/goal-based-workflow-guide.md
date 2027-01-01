# Goal-Based Development: A Plain-English Guide

Goal-based development means deciding **what outcome you want** before an assistant starts doing the work. You stay in charge of the outcome and every approval. The assistant handles the drafting, questions, and file preparation.

## Who does what

- **You (the human):** Choose the outcome, answer questions that genuinely change the goal, review the wording, decide whether to approve it, and decide when (or whether) to start it.
- **The assistant:** Guides the steps, reads relevant project context, asks only questions that materially affect the goal, drafts and revises the proposal, and prepares the final prompt for you to paste into OMP.

## Where goals live: proposals and one active link

- **Proposal library:** Every proposal you draft stays in `docs/goal-proposals/`. Nothing is deleted or overwritten when you pick a favorite.
- **Active goal link:** The file `./GOAL.MD` at the project root is a **symlink** (a shortcut link) pointing to one selected, approved proposal.
- **One active, many saved:** There is only one active goal at root through `./GOAL.MD`, but you can keep as many proposals as you like in `docs/goal-proposals/`.

For example, your folder might look like this:

```text
GOAL.MD -> docs/goal-proposals/export-csv-reports.md   (the one active link)
docs/goal-proposals/
  export-csv-reports.md                                (approved and active)
  export-pdf-invoices.md                               (kept, not active)
  bulk-rename-tags.md                                  (earlier draft, still kept)
```

**Activating** a proposal means asking the assistant to point `./GOAL.MD` at it. Activation requires your explicit approval. It only changes that symlink target — the previously linked proposal stays untouched in `docs/goal-proposals/`, and all other proposals remain there too. Activation does **not** start work, run code, or launch OMP goal mode.

## The step-by-step workflow

1. **Intake — describe the outcome**
   - _What you do:_ Say what you want to achieve in plain language. Rough is fine.
   - _What the assistant does:_ Reads relevant project context and asks only questions whose answers materially change the goal, boundaries, or success criteria.
2. **Draft and review — read it as an instruction**
   - _What you do:_ Read the draft as the actual instruction someone will follow, not a rough note. Check the outcome, success criteria, boundaries, and stop conditions. Ask for changes where it is vague or wrong.
   - _What the assistant does:_ Drafts the proposal in `docs/goal-proposals/` using five sections: `Objective`, `Success criteria`, `Verification`, `Boundaries`, and `Stop conditions`. Revises it based on your feedback.
3. **Approval — choose the one you want**
   - _What you do:_ Explicitly approve a specific proposal (or decide none are ready yet).
   - _What the assistant does:_ Waits for your explicit approval. Never assumes a draft is approved just because it looks finished.
4. **Activation — point `./GOAL.MD` at the approved proposal**
   - _What you do:_ Explicitly tell the assistant to activate that approved proposal (now or later).
   - _What the assistant does:_ Updates only the `./GOAL.MD` symlink to point to the approved file. All proposals stay saved. Nothing starts executing.
5. **OMP handoff — start only when you are ready**
   - _What you do:_ When you actually want work to begin, paste the full prompt the assistant prepared into OMP.
   - _What the assistant does:_ Prepares a final prompt that contains the **full text of the approved goal**, ready for you to paste.

## Starting the goal in OMP (and why paths alone fail)

The final prompt from the assistant contains the **complete approved goal text**, not just a file path.

- **`/guided-goal` is not a file-path loader.** It starts an interview with an initial idea and asks one concise question at a time. When that interview finishes and covers the five required sections (`Objective`, `Success criteria`, `Verification`, `Boundaries`, `Stop conditions`), OMP **immediately creates and enables goal mode**. Completing the interview starts the goal.
- **Paste the full goal, not just a path.** Give `/guided-goal` the full approved goal text so it does not have to re-ask questions you already answered. Then respond only to genuine remaining ambiguities it raises.
- **Never paste only a path** after `/guided-goal` or `/goal set`. Neither command automatically reads a Markdown file from a path.
- **Alternative: `/goal set`.** If you use `/goal set`, it takes an objective string as its argument — so you must supply the **full goal body text** after it, not a path to `./GOAL.MD` or a proposal file.
- **Note on `./GOAL.MD`:** Activating the symlink at root is a convenient saved pointer, but `./GOAL.MD` is not automatically loaded or run just because it exists or is mentioned.

### Example of the final prompt wrapper

When you are ready, the assistant gives you a message shaped like this, with `<full approved goal text>` replaced by the entire goal body:

```text
/guided-goal <full approved goal text — paste the complete Objective, Success criteria,
Verification, Boundaries, and Stop conditions here, not a file path>
```

Or, using the direct alternative:

```text
/goal set <full approved goal body pasted here in full, not a path>
```

## Written, approved, activated, completed — what the statuses mean

These stages are separate. Reaching an earlier one is never proof that the work is done.

| Status        | What it actually means                                                                                                                    |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Drafted**   | A proposal file exists in `docs/goal-proposals/`. Nothing is approved or running.                                                         |
| **Approved**  | You explicitly accepted a proposal's wording. Still no work has started.                                                                  |
| **Activated** | `./GOAL.MD` points to that approved proposal. The link changed; execution has not started.                                                |
| **Executing** | You started the goal in OMP (via a completed `/guided-goal` interview or `/goal set` with full text) and the assistant is doing the work. |
| **Completed** | The work finished and later verification checked **observed evidence** against the success criteria.                                      |

### Verification and evidence plans

Verification is a separate, later activity after execution — not part of writing or activating the goal. It relies on **observed evidence** (what actually happened or was checked) and a clear per-criterion status such as `met`, `unmet`, or `not-verified`.

An **evidence plan** — a note describing what evidence to collect — is optional. It is never created automatically and is never required before you can start a goal. Even when one exists, it is only a plan: it does not prove the goal was achieved. A written, approved, or activated goal is also not a completed goal.

> **When you are ready to start**
>
> You do not need an evidence plan to begin. You only need:
>
> 1. A proposal whose wording you have reviewed and explicitly approved.
> 2. Optional activation of `./GOAL.MD` (useful for keeping track of the active choice, not required to paste a prompt).
> 3. The assistant's final prompt containing the **full approved goal text**, pasted by you into OMP when you choose to begin.

## Scope of this guide

Creating this guide only added `docs/goal-based-workflow-guide.md`. It did not change any existing proposal in `docs/goal-proposals/`, the `./GOAL.MD` symlink, application code, configuration, dependencies, or settings. It did not start goal mode, run application tests, or run any build, and it does not execute any goal it describes.
