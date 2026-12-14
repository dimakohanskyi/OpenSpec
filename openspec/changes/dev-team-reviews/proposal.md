# Proposal

## Why

Agents must take a plan and code from an agreed idea to a PR with no human review in the middle. The human joins at the start (explore and agreement), at merge, at learn, and when an agent escalates.

## What Changes

- Explore captures `agreement.md` when the person agrees. Propose, ff, continue, and new use it as the source of truth.
- New `plan-review` workflow: an independent agent checks the plan against the agreement and writes `reviews/plan-<n>.md`.
- New `code-review` workflow: an independent agent checks the PR diff against the plan and posts one comment and one label.
- `review` stays the QA check and runs beside `code-review`.
- README gets the new flow and a "Verdicts" table. The spec-driven docs describe the same flow.

## Scenarios

### Scenario: Explore captures the agreement

- **WHEN** the person says the picture is clear and agrees to capture
- **THEN** explore runs `openspec new change`, writes `agreement.md` with all seven sections, and writes `Confirmed: yes` after the person confirms

### Scenario: Propose follows the agreement

- **WHEN** `agreement.md` exists in the change
- **THEN** the proposal covers every acceptance criterion and stays out of the non-goals

### Scenario: Plan review on the host

- **WHEN** `$SANDBOX_NAME` is empty and the person runs plan-review
- **THEN** the skill stops and names the sandbox command

### Scenario: Plan review report

- **WHEN** plan-review runs in a sandbox on a change
- **THEN** it writes `reviews/plan-<n>.md` with `Verdict: pass`, `Verdict: changes`, or `Verdict: needs-human` on line 1, and edits no other file

### Scenario: Code review result

- **WHEN** code-review runs in a sandbox on a PR
- **THEN** it posts one comment, sets one `code-review:*` label, and never approves, pushes, or merges

### Scenario: Skills install

- **WHEN** the person turns on `plan-review` and `code-review` in `openspec config profile` and runs `openspec update`
- **THEN** `skills/openspec-plan-review` and `skills/openspec-code-review` are installed

## Impact

`src/core/templates/workflows/`, workflow registration files, generated `skills/`, tests, README, `docs-lab/reference/schemas/spec-driven/index.md`. No change to the artifact graph.
