# spec-driven

> The default workflow's artifacts: their order, their formats, and the change folder they produce.

`spec-driven` is OpenSpec's built-in default schema. [schema.yaml](../schema-yaml.md) defines the fields it sets.

## Artifacts

The workflow drafts three artifacts:

| Artifact | File | Purpose |
|---|---|---|
| [`proposal`](#proposalmd) | `proposal.md` | Why the change is needed, and its acceptance scenarios |
| [`design`](#designmd) | `design.md` | How to build it |
| [`tasks`](#tasksmd) | `tasks.md` | The implementation checklist |

## Drafting order

```text
proposal ── design ── tasks ── apply
```

Proposal comes first, then design, then tasks. Implementation ([apply](#apply)) starts once `tasks.md` is in place.

One artifact can be skipped:

- **`design`**: when none of [its conditions](#designmd) apply, the agent leaves it out and drafts `tasks` anyway.

## Agents and reviews

This fork adds agent steps around the three artifacts. The flow:

```text
explore (+ agreement) → propose → plan-review → apply → code-review ∥ review (QA) → merge → learn
                           ↺ propose after "changes"        ↺ apply after "changes", both reviews run again
```

- **explore** can write `agreement.md` when you agree to capture: goal, numbered acceptance criteria, decisions, non-goals, constraints, allowed areas, and open questions. You confirm it, and explore writes `Confirmed: yes` on top. It is not an artifact: `openspec status` does not list it. When it exists, `propose`, `ff`, `continue`, and `new` treat it as the source of truth. The proposal covers every acceptance criterion and stays out of the non-goals.
- **plan-review** runs in a sandbox. It reads the agreement and the plan, never the explore or propose session. It writes `reviews/plan-<n>.md`. Line 1 is `Verdict: pass`, `Verdict: changes`, or `Verdict: needs-human`. It edits nothing else.
- **code-review** and **review** (QA) run at the same time on the same PR, each in its own sandbox. Code review checks the diff against the plan. QA proves the behavior from the intent only. Each sets a PR label (`code-review:*` and `review:*`).
- You merge. You run learn.

The [README](https://github.com/dimakohanskyi/OpenSpec#verdicts) lists the verdict words for each workflow.

## Example change folder

A change named `add-user-auth`, with every artifact drafted:

```text
openspec/changes/add-user-auth/
├── .openspec.yaml      change metadata, written when the change is created
├── agreement.md        optional, written by explore
├── proposal.md
├── design.md
├── tasks.md
└── reviews/
    └── plan-1.md       optional, written by plan-review
```

## proposal.md

Establishes why the change is needed.

### Structure

The template the agent receives as the output format ([templates/proposal.md](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/templates/proposal.md)):

```md
# Proposal

## Why

<!-- Explain the motivation for this change. What problem does this solve? Why now? -->

## What Changes

<!-- Describe what will change. Be specific about new behavior, modifications, or removals. Mark breaking changes with **BREAKING**. -->

## Scenarios

<!-- One scenario per observable behavior. Each scenario is a test case. Use WHEN and THEN
     bullets. Add AND bullets when needed. Do not name internal classes or functions. -->

### Scenario: <name>

- **WHEN** <trigger>
- **THEN** <observable outcome>

## Impact

<!-- Affected code, APIs, dependencies, systems -->
```

### Instructions

The instruction sent to the agent when it drafts this artifact (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

```md
Create the proposal document that establishes WHY this change is needed.

Sections:
- **Why**: 1-2 sentences on the problem or opportunity. What problem does this solve? Why now?
- **What Changes**: Bullet list of changes. Be specific about new behavior, modifications, or removals. Mark breaking changes with **BREAKING**.
- **Scenarios**: The acceptance scenarios for this change. One scenario per observable behavior. Each scenario is `### Scenario: <name>` followed by `- **WHEN**` and `- **THEN**` bullets (add `- **AND**` bullets when needed). Each scenario is a test case: the review and the verification check the work against it.
- **Impact**: Affected code, APIs, dependencies, or systems.

Write scenarios for behavior users or other systems can observe. Do not
name internal classes, functions, or libraries in a scenario. If the
change has no observable behavior (pure refactor, tooling, docs), write
one scenario that states what stays the same or what the maintainer can
now do. Do not invent a scenario just to fill the section.

Keep it concise (1-2 pages). Focus on the "why" not the "how" -
implementation details belong in design.md.

This is the foundation - design and tasks build on this.
```

## design.md

Explains how to implement the change. Drafted only when the change needs one.

### Structure

The template the agent receives as the output format ([templates/design.md](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/templates/design.md)):

```md
# Design

## Context

<!-- Current state and constraints that shape the approach. See proposal.md for motivation - don't restate it -->

## Goals / Non-Goals

**Goals:**
<!-- What this design aims to achieve -->

**Non-Goals:**
<!-- What is explicitly out of scope -->

## Decisions

<!-- Key design decisions with rationale and alternatives considered -->

## Risks / Trade-offs

<!-- Known risks and trade-offs -->
```

### Instructions

The instruction sent to the agent when it drafts this artifact (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

```md
Create the design document that explains HOW to implement the change.

When to include design.md (create only if any apply):
- Cross-cutting change (multiple services/modules) or new architectural pattern
- New external dependency or significant data model changes
- Security, performance, or migration complexity
- Ambiguity that benefits from technical decisions before coding

Sections:
- **Context**: Only the current state and constraints needed to explain the approach. Reference the proposal for motivation instead of restating it (e.g., "See proposal.md - Why").
- **Goals / Non-Goals**: What this design achieves and explicitly excludes. Don't restate the proposal's scope - add only design-level boundaries.
- **Decisions**: Key technical choices with rationale (why X over Y?). Include alternatives considered for each decision.
- **Risks / Trade-offs**: Known limitations, things that could go wrong. Format: [Risk] → Mitigation
- **Migration Plan**: Steps to deploy, rollback strategy (if applicable)
- **Open Questions**: Unknowns that can safely be answered later without
  changing the scenarios, the approach, or the task breakdown. Omit if none.

Open questions are for genuinely deferrable unknowns, not decisions you
skipped. If a question would change the scenarios, the chosen approach, or
the task breakdown, resolve it now - ask the user instead of guessing.

Focus on architecture and approach, not line-by-line implementation.
The proposal covers why and what; design covers how. Reference the
proposal for motivation and its scenarios for behavior -
if a section would only restate them, point to them instead.

Good design docs explain the "why" behind technical decisions.
```

## tasks.md

Breaks the implementation into checkable tasks. [apply](#apply) tracks progress here.

### Structure

The template the agent receives as the output format ([templates/tasks.md](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/templates/tasks.md)):

```md
# Tasks

## 1. <!-- Task Group Name -->

- [ ] 1.1 <!-- Task description -->
- [ ] 1.2 <!-- Task description -->

## 2. <!-- Task Group Name -->

- [ ] 2.1 <!-- Task description -->
- [ ] 2.2 <!-- Task description -->
```

### Instructions

The instruction sent to the agent when it drafts this artifact (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

````md
Create the task list that breaks down the implementation work.

Before writing tasks, check design.md for Open Questions. If any of them
would change what gets built, resolve them with the user first - do not
bake an unstated assumption into the task list.

**IMPORTANT: Follow the template below for tracked tasks.** The apply phase parses
checkbox format to track progress. A box holding only `x` counts as done,
upper or lower case and with any spacing, so `- [ x]` is done too. Every
other marker, including `- [~]`, `- [-]` and an empty `- []`, reads as
unfinished. A line with no checkbox is not tracked at all.

Guidelines:
- Group related tracked tasks under ## numbered headings
- Each tracked task MUST be a checkbox: `- [ ] X.Y Task description`
- Tasks should be small enough to complete in one session
- Order tasks by dependency (what must be done first?)
- Track only implementation and verification work. A line with no
  checkbox is not tracked, so do not write follow-up steps as tasks.
- Each task MUST state how to verify completion (a test, command,
  observable behavior, or delivered artifact). Put the verification in
  that task's checkbox description. Use a separate verification task only
  when it checks broader integration or system behavior that spans
  multiple implementation tasks.
- Each task group MUST land the tests and documentation its own work
  calls for. Do NOT collect testing or documentation into a final group -
  when a late group first exercises work from an early one, the failures
  cascade back through every group in between and force rework. A group
  whose work calls for neither, such as scaffolding or dependency setup,
  carries neither. A final group is for integration checks only, not for
  the tests and docs an earlier group owed.

Example:
```
# Tasks

## 1. Setup

- [ ] 1.1 Create new module structure and verify expected files are present
- [ ] 1.2 Add dependencies to package.json and verify package installation succeeds

## 2. Core Implementation

- [ ] 2.1 Implement data export function and verify the export test passes
- [ ] 2.2 Add CSV formatting utilities and verify unit tests cover quoting and delimiters
- [ ] 2.3 Document the export API in docs/export.md and verify the documented command runs as written
```

Reference the proposal scenarios for what needs to be built, design for how to build it.
````

## Apply

The handoff from planning to implementation. Apply is the phase that works through `tasks.md`, not an artifact.

- **Starts**: once `tasks.md` exists and lists at least one task.
- **Tracks**: the checkboxes in `tasks.md`. Checking them off is the progress record.
- **Ends**: every checkbox checked. OpenSpec then suggests reviewing the work.

### Settings

The apply settings (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

```yaml
apply:
  requires: [tasks]
  tracks: tasks.md
  # instruction: shown below
```

### Instructions

The instruction sent to the agent when implementation starts (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

````md
SANDBOX — check this first, on every start and every resume.
Run `echo "$SANDBOX_NAME"`. If it is empty, you are on the host: stop.
Do not edit code, create a ticket, or create a branch. Tell the user to run
`sandbox/apply.sh <repo-dir> <change-name>` from the hyperflow folder.
The sandbox is a private clone of the repo, so never create a git worktree.

START — before the first pending task (skip only if proposal.md has a
user-confirmed `Base branch:` line, `Jira:` too unless Jira is off, and you are
already on its task branch).
Jira is ON unless openspec/config.yaml `context` has `Jira: off`. When off, skip
every Jira step below (assignee question, ticket, transitions, comments), use
`<change-name>` as the branch name and `<proposal title>` as the PR title, and
leave the branch, commit, push and PR steps unchanged.
When on, use the configured Jira MCP; never hardcode ids.
0. Ask the user which existing branch to start from AND target the PR against:
   the default branch or a feature branch (for example, feature A for fixes).
   Wait for their answer before creating a ticket or a branch; never
   choose automatically. Verify the branch exists and record
   `Base branch: <base-branch>` in proposal.md. Reuse that confirmed choice on resume.
   If Jira is on, in the same question, ask who the Jira ticket should be assigned to; default
   to the current Jira user (the one the MCP is authenticated as) if they give no
   one. Resolve a named person to their account id via the Jira MCP user lookup.
1. Ticket (Jira on only): Jira project = `Jira project:` in openspec/config.yaml `context`.
   If missing, list visible Jira projects, pick the one matching the repo name,
   confirm with the user once, then add `Jira project: <KEY>` to that context.
   Create a Story (Task if no Story) — summary: proposal title; description:
   Why + What Changes from proposal.md, the tasks.md list, path of the change dir.
   Always set the assignee explicitly to the person chosen in step 0 (never leave
   it unassigned or to the project default) and tell the user who it went to.
   Put `Jira: <KEY-123> <url>` as line 2 of proposal.md. Move ticket to In Progress.
2. Checkout, branch `<KEY-123>-<change-name>` (`<change-name>` if Jira off):
   - On the confirmed base branch with no changes outside this change dir:
     `git switch -c <branch> <base-branch>` (uncommitted artifacts come along).
   - Otherwise the checkout has other changes: stop and report
     `STATUS: BLOCKED` with the changed files. Do not create a worktree.
   - Env files: never read `.env` or other `.env*` files. Use `.env.test` if it
     exists. A test that needs a missing secret is "Not verified" in the
     report, with the secret name as reason.
   Only if openspec/config.yaml `context` has `Commit artifacts: yes`, commit the
   change dir: `docs(<KEY-123>): openspec <change-name>`. Otherwise (the default)
   never stage or commit anything under openspec/.

Read context files, work through pending tasks, mark complete as you go.
Pause if you hit blockers or need clarification.

REVIEW — when every task is checked and the project's format/lint/tests pass:
1. Commit the rest (excluding openspec/ unless `Commit artifacts: yes`),
   `git push -u origin HEAD`.
   Make one commit per logical change. Use this message format:
   ```
   <type>(<KEY-123>): <imperative subject>

   Problem: <what was broken or missing>
   Cause: <what caused it, with file:line>
   Fix: <what changed>
   Verify: <test or command that proves it>

   Refs: <KEY-123> <jira-url>
   Assisted-by: <agent-name>/<model>
   Workflow: spec-driven
   ```
   - type: feat, fix, refactor, test, docs, chore, ci, or perf.
   - Scope: the Jira key. If Jira is off, use the code area (`feat(list): ...`)
     and omit the Refs line.
   - Subject: imperative, 72 characters or fewer, no period.
   - Breaking change: add `!` after the scope and a `BREAKING CHANGE: <what>` line.
   - Body: take the lines from proposal.md Why and What Changes. Write them in STE:
     one statement per line, 20 words or fewer, active voice, no hedging.
     Keep code names, paths, and commands exactly as they are.
     Wrap lines at 72 characters. Omit Cause when there is no defect.
   - Assisted-by: `<agent-name>/<model>`. `<agent-name>` is `Agent name:` in
     openspec/config.yaml `context`. If it is missing, use your agent runtime
     (for example `copilot-cli`). `<model>` is your model id, for example
     `claude-sonnet-4.5`. Write `unknown` for a part you cannot find.
     Example: `Assisted-by: atlas/claude-sonnet-4.5`.
     Never omit the Assisted-by and Workflow lines.
2. Unless `gh pr view` finds one, `gh pr create --base <base-branch>` using the
   confirmed `Base branch:` from proposal.md — title `<type>(<KEY-123>): <proposal title>` (the scope is the code area if Jira off),
   body: proposal summary, Jira link (if on), change dir path.
   Labels: `agent:<agent-name>` and `workflow:spec-driven`. Create a missing label
   first with `gh label create <label> --force`. If an existing PR targets
   a different base, pause and ask the user before changing it.
3. Jira on only: move the Jira ticket to the transition containing "Review" (none: list and ask);
   comment the PR URL on it.
4. Print the final report in ASD-STE100 Simplified Technical English (STE):
   one statement per sentence, 20 words or fewer for instructions, active voice,
   imperative for actions, no hedging. Use these headers exactly:
   ```
   STATUS: DONE | PARTIAL | BLOCKED
   CHANGE: <change-name>  JIRA: <KEY-123 + status, or off>  BRANCH: <branch>
   AGENT: <agent-name>/<model>  WORKFLOW: spec-driven
   PR: <url>

   RESULT
   - <what the system does now, one fact per line>

   CHANGES
   - <file:line> — <imperative description>

   VERIFICATION
   - <command>: <result>
   - Not verified: <item>. Reason: <reason>.

   RISKS
   - <risk, or "None found.">

   ACTIONS FOR YOU
   1. <imperative action>
   ```
   Add an action: "After merge, run `sandbox/done.sh <sandbox-name>` on the host."
   Use the value of `$SANDBOX_NAME` as `<sandbox-name>`.
````

## schema.yaml

The complete [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml), with instruction bodies elided. Each is shown in full in its section above.

```yaml
name: spec-driven
version: 1
description: Default OpenSpec workflow - proposal → design → tasks
artifacts:
  - id: proposal
    generates: proposal.md
    description: Initial proposal document outlining the change
    template: proposal.md
    # instruction: shown in full under proposal.md above
    requires: []

  - id: design
    generates: design.md
    description: Technical design document with implementation details
    template: design.md
    # instruction: shown in full under design.md above
    requires:
      - proposal

  - id: tasks
    generates: tasks.md
    description: Implementation checklist with trackable tasks
    template: tasks.md
    # instruction: shown in full under tasks.md above
    requires:
      - design

apply:
  requires: [tasks]
  tracks: tasks.md
  # instruction: shown in full under Apply above
```
